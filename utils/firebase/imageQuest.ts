/**
 * ImageQuest Firebase Service
 *
 * Serviciu pentru gestionarea quest-urilor și integrarea cu Firebase și Gemini AI
 */

import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  updateDoc,
  arrayUnion,
  increment,
} from 'firebase/firestore';
import { ref, getDownloadURL } from 'firebase/storage';
import { db } from './config';
import type { ImageQuest, ImageComparisonResult } from '@/models/ImageQuest';
import { compareImages } from '../gemini';
import { haversineDistance } from '@/domain/geo/distance';
import type { LatLng } from '@/domain/geo/grid';

const IMAGE_QUESTS_COLLECTION = 'imageQuests';
const CLIENTS_COLLECTION = 'clients';
const CONFIDENCE_THRESHOLD = 90; // Nivel minim de încredere pentru a marca quest-ul ca rezolvat (90%)

/**
 * Obține toate ImageQuests active din Firebase
 */
export const getAllImageQuests = async (): Promise<ImageQuest[]> => {
  try {
    const questsRef = collection(db, IMAGE_QUESTS_COLLECTION);
    const snapshot = await getDocs(questsRef);
    
    const quests: ImageQuest[] = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      quests.push({
        questId: docSnap.id,
        orgId: data.orgId,
        description: data.description,
        latitude: data.latitude,
        longitude: data.longitude,
        imageUrl: data.imageUrl,
        score: data.score || 100,
        questRadius: data.questRadius || 100,
        createdAt: data.createdAt,
      });
    });
    
    return quests;
  } catch (error) {
    console.error('Eroare la încărcarea quest-urilor:', error);
    throw new Error('Nu s-au putut încărca quest-urile de imagini');
  }
};

/**
 * Obține un ImageQuest specific după ID
 */
export const getImageQuestById = async (questId: string): Promise<ImageQuest | null> => {
  try {
    const questRef = doc(db, IMAGE_QUESTS_COLLECTION, questId);
    const questDoc = await getDoc(questRef);
    
    if (!questDoc.exists()) {
      return null;
    }
    
    const data = questDoc.data();
    return {
      questId: questDoc.id,
      orgId: data.orgId,
      description: data.description,
      latitude: data.latitude,
      longitude: data.longitude,
      imageUrl: data.imageUrl,
      score: data.score || 100,
      questRadius: data.questRadius || 100,
      createdAt: data.createdAt,
    };
  } catch (error) {
    console.error('Eroare la încărcarea quest-ului:', error);
    throw new Error('Nu s-a putut încărca quest-ul de imagini');
  }
};

/**
 * Obține ImageQuests apropiate bazat pe locația utilizatorului
 */
export const getNearbyImageQuests = async (
  userLocation: LatLng,
  radiusMeters: number = 1000
): Promise<ImageQuest[]> => {
  try {
    const allQuests = await getAllImageQuests();
    
    // Filtrează quest-urile după distanță
    const nearbyQuests = allQuests.filter((quest) => {
      const questLocation: LatLng = {
        lat: quest.latitude,
        lng: quest.longitude,
      };
      
      const distance = haversineDistance(userLocation, questLocation);
      return distance <= radiusMeters;
    });
    
    return nearbyQuests;
  } catch (error) {
    console.error('Eroare la încărcarea quest-urilor apropiate:', error);
    throw new Error('Nu s-au putut încărca quest-urile apropiate');
  }
};

/**
 * Găsește cel mai bun ImageQuest pentru imaginea capturată de utilizator
 * Compară imaginea cu quest-urile apropiate și returnează cea mai bună potrivire
 */
export const findMatchingQuest = async (
  userImageUri: string,
  userLocation: LatLng,
  clientId: string
): Promise<{
  quest: ImageQuest | null;
  comparisonResult: ImageComparisonResult;
}> => {
  try {
    // Obține toate quest-urile și filtrează-le după raza lor individuală
    const allQuests = await getAllImageQuests();
    
    // Filtrează quest-urile care sunt în raza lor specificată
    const nearbyQuests = allQuests.filter((quest) => {
      const questLocation: LatLng = {
        lat: quest.latitude,
        lng: quest.longitude,
      };
      
      const distance = haversineDistance(userLocation, questLocation);
      return distance <= quest.questRadius; // Folosește raza specifică quest-ului
    });
    
    if (nearbyQuests.length === 0) {
      return {
        quest: null,
        comparisonResult: {
          isMatch: false,
          confidence: 0,
          reasoning: 'Nu există quest-uri disponibile în locația ta curentă',
        },
      };
    }

    // Obține datele clientului pentru a verifica quest-urile rezolvate
    const clientRef = doc(db, CLIENTS_COLLECTION, clientId);
    const clientDoc = await getDoc(clientRef);
    const solvedQuestIds = clientDoc.exists() 
      ? (clientDoc.data().imageQuestSolvedIds || []) 
      : [];

    // Filtrează quest-urile deja rezolvate
    const unsolvedQuests = nearbyQuests.filter(
      (q) => !solvedQuestIds.includes(parseInt(q.questId))
    );

    if (unsolvedQuests.length === 0) {
      return {
        quest: null,
        comparisonResult: {
          isMatch: false,
          confidence: 0,
          reasoning: 'Toate quest-urile din apropiere au fost completate',
        },
      };
    }

    // Compară cu fiecare quest din apropiere și găsește cea mai bună potrivire
    let bestMatch: { quest: ImageQuest; result: ImageComparisonResult } | null = null;

    for (const quest of unsolvedQuests) {
      if (!quest.imageUrl) continue;

      try {
        // Obține URL-ul imaginii de referință din Firebase Storage dacă este necesar
        let referenceImageUrl = quest.imageUrl;
        if (!referenceImageUrl.startsWith('http')) {
          // Dacă este un path Firebase Storage, obține URL-ul de download
          // const imageRef = ref(storage, quest.imageUrl);
          // referenceImageUrl = await getDownloadURL(imageRef);
          // Pentru moment presupunem că imageUrl este deja un URL complet
        }

        // Compară imaginile folosind Gemini AI
        const comparisonResult = await compareImages(
          userImageUri,
          referenceImageUrl,
          quest.description
        );

        // Actualizează cea mai bună potrivire dacă aceasta este mai bună
        // Și verifică că confidence este peste threshold-ul de 90%
        if (
          comparisonResult.isMatch &&
          comparisonResult.confidence >= CONFIDENCE_THRESHOLD &&
          (!bestMatch || comparisonResult.confidence > bestMatch.result.confidence)
        ) {
          bestMatch = {
            quest,
            result: comparisonResult,
          };
        }
      } catch (error) {
        console.error(`Eroare la compararea cu quest-ul ${quest.questId}:`, error);
        // Continuă cu următorul quest
      }
    }

    if (!bestMatch) {
      return {
        quest: null,
        comparisonResult: {
          isMatch: false,
          confidence: 0,
          reasoning: 'Nu s-a găsit niciun quest potrivit în această zonă',
        },
      };
    }

    return {
      quest: bestMatch.quest,
      comparisonResult: {
        ...bestMatch.result,
        matchedQuestId: bestMatch.quest.questId,
      },
    };
  } catch (error) {
    console.error('Eroare la găsirea quest-ului potrivit:', error);
    throw new Error('Nu s-a putut procesa imaginea');
  }
};

/**
 * Marchează un ImageQuest ca rezolvat pentru un client
 * Actualizează lista de quest-uri rezolvate și scorul acumulat al clientului
 */
export const markQuestAsSolved = async (
  clientId: string,
  questId: string,
  pointsEarned: number = 100
): Promise<void> => {
  try {
    const clientRef = doc(db, CLIENTS_COLLECTION, clientId);
    
    await updateDoc(clientRef, {
      imageQuestSolvedIds: arrayUnion(parseInt(questId)),
      accumulatedScore: increment(pointsEarned),
    });
  } catch (error) {
    console.error('Eroare la marcarea quest-ului ca rezolvat:', error);
    throw new Error('Nu s-a putut actualiza statusul quest-ului');
  }
};

/**
 * Obține toate ImageQuests cu statusul lor (rezolvat/nerezolvat) pentru un client
 */
export const getQuestsWithStatus = async (
  clientId: string
): Promise<Array<ImageQuest & { isSolved: boolean }>> => {
  try {
    const allQuests = await getAllImageQuests();
    const clientRef = doc(db, CLIENTS_COLLECTION, clientId);
    const clientDoc = await getDoc(clientRef);
    const solvedQuestIds = clientDoc.exists() 
      ? (clientDoc.data().imageQuestSolvedIds || []) 
      : [];

    return allQuests.map((quest) => ({
      ...quest,
      isSolved: solvedQuestIds.includes(parseInt(quest.questId)),
    }));
  } catch (error) {
    console.error('Eroare la încărcarea quest-urilor cu status:', error);
    throw new Error('Nu s-au putut încărca quest-urile');
  }
};

/**
 * Trimite imaginea capturată de utilizator pentru verificarea quest-ului
 * Workflow complet: găsește quest-ul potrivit, verifică și actualizează progresul utilizatorului
 */
export const submitQuestImage = async (
  userImageUri: string,
  userLocation: LatLng,
  clientId: string
): Promise<{
  success: boolean;
  quest?: ImageQuest;
  result: ImageComparisonResult;
  pointsEarned?: number;
}> => {
  try {
    // Găsește quest-ul potrivit
    const { quest, comparisonResult } = await findMatchingQuest(
      userImageUri,
      userLocation,
      clientId
    );

    if (!quest || !comparisonResult.isMatch) {
      return {
        success: false,
        result: comparisonResult,
      };
    }

    // Calculează punctele bazate pe scorul quest-ului, nu pe confidence
    const pointsEarned = quest.score;

    // Marchează quest-ul ca rezolvat
    await markQuestAsSolved(clientId, quest.questId, pointsEarned);

    return {
      success: true,
      quest,
      result: comparisonResult,
      pointsEarned,
    };
  } catch (error) {
    console.error('Eroare la trimiterea imaginii pentru quest:', error);
    throw new Error('Nu s-a putut trimite imaginea pentru quest');
  }
};
