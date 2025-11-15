/**
 * Gemini AI Service
 *
 * Serviciu pentru compararea imaginilor folosind Google Gemini Vision API
 */

import type { ImageComparisonResult } from '@/models/ImageQuest';
import { GoogleGenerativeAI } from '@google/generative-ai';
import Constants from 'expo-constants';
import { File } from 'expo-file-system';

// Inițializare Gemini AI cu API key din configurare
const GEMINI_API_KEY = Constants.expoConfig?.extra?.geminiApiKey || '';

if (!GEMINI_API_KEY) {
  console.warn('Gemini API Key nu este configurat! Verifică fișierul .env');
}

const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

/**
 * Convertește URI-ul imaginii în format base64
 */
const imageToBase64 = async (imageUri: string): Promise<string> => {
  try {
    console.log('📄 [imageToBase64] Converting image to base64, URI:', imageUri);
    const file = new File(imageUri);
    const base64 = await file.base64();
    console.log('✅ [imageToBase64] Conversion successful, length:', base64.length);
    return base64;
  } catch (error) {
    console.error('❌ [imageToBase64] Error converting image to base64:', error);
    console.error('❌ [imageToBase64] URI was:', imageUri);
    throw new Error('Nu s-a putut procesa imaginea');
  }
};

/**
 * Descarcă imagine de la un URL și o convertește în base64
 */
const downloadImageToBase64 = async (imageUrl: string): Promise<string> => {
  try {
    console.log('🌐 [downloadImageToBase64] Fetching image from URL:', imageUrl);
    const response = await fetch(imageUrl);
    console.log('📡 [downloadImageToBase64] Fetch response status:', response.status);

    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.status} ${response.statusText}`);
    }

    const blob = await response.blob();
    console.log('📦 [downloadImageToBase64] Blob received, size:', blob.size, 'type:', blob.type);

    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        // Elimină prefixul "data:image/jpeg;base64,"
        const base64Data = base64String.split(',')[1];
        console.log('✅ [downloadImageToBase64] Image converted to base64, length:', base64Data.length);
        resolve(base64Data);
      };
      reader.onerror = (error) => {
        console.error('❌ [downloadImageToBase64] FileReader error:', error);
        reject(error);
      };
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    console.error('❌ [downloadImageToBase64] Error downloading image:', error);
    console.error('❌ [downloadImageToBase64] URL was:', imageUrl);
    throw new Error('Nu s-a putut descărca imaginea de referință');
  }
};

/**
 * Compară imaginea utilizatorului cu o imagine de referință folosind Gemini Vision AI
 * 
 * @param userImageUri - URI-ul imaginii capturate de utilizator
 * @param referenceImageUrl - URL-ul imaginii de referință din ImageQuest
 * @param questDescription - Descrierea obiectului/locației de căutat
 * @returns Rezultatul comparației cu nivel de încredere
 */
export const compareImages = async (
  userImageUri: string,
  referenceImageUrl: string,
  questDescription: string
): Promise<ImageComparisonResult> => {
  try {
    console.log('🤖 [compareImages] Starting image comparison with Gemini AI...');
    console.log('📸 [compareImages] User image URI:', userImageUri);
    console.log('🖼️ [compareImages] Reference image URL:', referenceImageUrl);
    console.log('📝 [compareImages] Quest description:', questDescription);

    // Folosește modelul Gemini 2.0 Flash pentru vision
    console.log('🔧 [compareImages] Initializing Gemini model...');
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-exp' });

    // Convertește ambele imagini în base64
    console.log('🔄 [compareImages] Converting user image to base64...');
    const userImageBase64 = await imageToBase64(userImageUri);
    console.log('✅ [compareImages] User image converted, length:', userImageBase64.length);

    // Descarcă și convertește imaginea de referință
    let referenceImageBase64: string;
    if (referenceImageUrl.startsWith('http')) {
      console.log('🌐 [compareImages] Downloading reference image from URL...');
      referenceImageBase64 = await downloadImageToBase64(referenceImageUrl);
      console.log('✅ [compareImages] Reference image downloaded and converted, length:', referenceImageBase64.length);
    } else {
      console.log('📁 [compareImages] Converting local reference image to base64...');
      referenceImageBase64 = await imageToBase64(referenceImageUrl);
      console.log('✅ [compareImages] Reference image converted, length:', referenceImageBase64.length);
    }

    // Creează prompt-ul pentru compararea imaginilor
    const prompt = `Ești un expert în compararea imaginilor. Compară aceste două imagini și determină dacă arată același obiect, monument sau subiect.

Descrierea Quest-ului: ${questDescription}

Te rog să analizezi:
1. Ambele imagini conțin același subiect/obiect principal descris în quest?
2. Consideră diferite unghiuri, iluminări și vederi parțiale ca fiind valide
3. Oferă un scor de încredere de la 0-100
4. Explică pe scurt raționamentul tău

Răspunde DOAR în acest format JSON exact:
{
  "isMatch": true/false,
  "confidence": număr (0-100),
  "reasoning": "explicație scurtă"
}`;

    console.log('📤 [compareImages] Sending request to Gemini AI...');
    // Generează răspunsul cu ambele imagini
    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: referenceImageBase64,
          mimeType: 'image/jpeg',
        },
      },
      {
        inlineData: {
          data: userImageBase64,
          mimeType: 'image/jpeg',
        },
      },
    ]);

    console.log('📥 [compareImages] Received response from Gemini AI');
    const response = await result.response;
    const text = response.text();
    console.log('📄 [compareImages] Response text:', text);

    // Extrage JSON-ul din răspuns
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error('❌ [compareImages] Invalid response format - no JSON found in response');
      throw new Error('Format de răspuns invalid de la Gemini AI');
    }

    console.log('🔍 [compareImages] Parsing JSON from response...');
    const comparisonData = JSON.parse(jsonMatch[0]);
    console.log('✅ [compareImages] Parsed comparison data:', comparisonData);

    const finalResult = {
      isMatch: comparisonData.isMatch,
      confidence: comparisonData.confidence,
      reasoning: comparisonData.reasoning,
    };

    console.log('🎉 [compareImages] Image comparison complete!');
    console.log('📊 [compareImages] Final result:', finalResult);

    return finalResult;
  } catch (error) {
    console.error('❌ [compareImages] Error during image comparison:', error);
    console.error('❌ [compareImages] Error stack:', error instanceof Error ? error.stack : 'No stack trace');
    throw new Error('Nu s-au putut compara imaginile. Te rog încearcă din nou.');
  }
};

/**
 * Analizează o singură imagine pentru a extrage informații despre obiect/monument
 * Util pentru validarea că imaginea capturată conține conținut relevant
 */
export const analyzeImage = async (imageUri: string): Promise<string> => {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-exp' });
    const imageBase64 = await imageToBase64(imageUri);

    const prompt = `Descrie obiectele principale, monumentele sau subiectele vizibile în această imagine. 
Fii concis și concentrează-te pe elementele cele mai importante.`;

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: imageBase64,
          mimeType: 'image/jpeg',
        },
      },
    ]);

    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error('Eroare la analiza imaginii:', error);
    throw new Error('Nu s-a putut analiza imaginea');
  }
};

/**
 * Validează că imaginea utilizatorului conține obiectul așteptat
 * Poate fi folosit înainte de compararea cu imaginile de referință pentru a economisi apeluri API
 */
export const validateImageContent = async (
  imageUri: string,
  expectedObject: string
): Promise<{ isValid: boolean; confidence: number; description: string }> => {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-exp' });
    const imageBase64 = await imageToBase64(imageUri);

    const prompt = `Această imagine conține "${expectedObject}"? 
Analizează imaginea și răspunde DOAR în acest format JSON:
{
  "isValid": true/false,
  "confidence": număr (0-100),
  "description": "descriere scurtă a ce vezi"
}`;

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: imageBase64,
          mimeType: 'image/jpeg',
        },
      },
    ]);

    const response = await result.response;
    const text = response.text();
    
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Format de răspuns invalid');
    }

    return JSON.parse(jsonMatch[0]);
  } catch (error) {
    console.error('Eroare la validarea conținutului imaginii:', error);
    throw new Error('Nu s-a putut valida imaginea');
  }
};
