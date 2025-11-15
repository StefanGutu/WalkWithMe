# Gemini AI Image Quest Integration

## Prezentare Generală

Această integrare adaugă funcționalitate de recunoaștere a imaginilor folosind Google Gemini AI pentru a compara pozele făcute de utilizatori cu quest-uri bazate pe imagini din backend (Firebase).

## Fișiere Create

### 1. `models/ImageQuest.ts`
- Definește modelul TypeScript pentru ImageQuest conform schemei din `Docs/WalkWithMeClass.drawio.svg`
- Include interfețe pentru:
  - `ImageQuest` - structura unui quest
  - `ImageComparisonResult` - rezultatul comparației AI
  - Funcții de validare

### 2. `utils/gemini.ts`
- Serviciu pentru integrarea cu Gemini Vision API
- Funcții principale:
  - `compareImages()` - Compară imaginea utilizatorului cu imaginea de referință
  - `analyzeImage()` - Analizează o singură imagine
  - `validateImageContent()` - Validează că imaginea conține obiectul așteptat

### 3. `utils/firebase/imageQuest.ts`
- Serviciu pentru gestionarea quest-urilor în Firebase
- Funcții principale:
  - `getAllImageQuests()` - Obține toate quest-urile
  - `getNearbyImageQuests()` - Găsește quest-uri în apropierea utilizatorului
  - `findMatchingQuest()` - Găsește cel mai bun quest pentru imaginea capturată
  - `submitQuestImage()` - Workflow complet pentru trimiterea imaginii
  - `markQuestAsSolved()` - Marchează quest-ul ca rezolvat și actualizează punctele

### 4. Actualizări în `app/(tabs)/map.tsx`
- Adaugă funcționalitate de captare imagine cu cameră
- Procesează imaginea folosind Gemini AI
- Afișează rezultatele în modal
- Actualizează scorul utilizatorului când quest-ul este rezolvat

## Configurare

### 1. Instalează dependențele necesare

```bash
npm install @google/generative-ai expo-file-system
```

### 2. Configurează variabilele de mediu

Copiază fișierul `.env.example` în `.env` și adaugă credențialele tale:

```bash
# Gemini AI Configuration
GEMINI_API_KEY=your_gemini_api_key_here

# Firebase Configuration (dacă nu sunt deja configurate)
FIREBASE_API_KEY=your_api_key_here
FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
FIREBASE_APP_ID=your_app_id
```

### 3. Obține Gemini API Key

1. Vizitează [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Creează un API key nou
3. Adaugă cheia în fișierul `.env`

### 4. Configurare Firebase

Asigură-te că ai următoarele colecții în Firestore:

#### Colecția `imageQuests`
```typescript
{
  questId: string,          // Auto-generat de Firestore
  orgId: string,            // ID organizator
  description: string,      // Descrierea quest-ului
  latitude: number,         // Latitudine locație
  longitude: number,        // Longitudine locație
  imageUrl: string,         // URL imagine de referință
  createdAt: Timestamp      // Data creării
}
```

#### Colecția `clients`
```typescript
{
  clientId: string,              // UID Firebase Auth
  name: string,                  // Numele utilizatorului
  email: string,                 // Email
  accumulatedScore: number,      // Scorul total
  mapGridIds: number[],          // Grid-uri vizitate
  imageQuestSolvedIds: number[], // Quest-uri rezolvate
  createdAt: Timestamp           // Data creării
}
```

## Cum Funcționează

### Fluxul Complet

1. **Utilizatorul face o poză**
   - Apasă butonul de cameră de pe hartă
   - Face o poză unui monument/locație

2. **Procesare locală**
   - Se verifică locația utilizatorului
   - Imaginea este convertită în base64

3. **Găsire quest-uri apropiate**
   - Se caută quest-uri în raza de 100m
   - Se filtrează quest-urile deja rezolvate

4. **Comparare cu Gemini AI**
   - Pentru fiecare quest aproape, se compară imaginile
   - Gemini analizează dacă conțin același obiect
   - Returnează nivel de încredere (0-100%)

5. **Actualizare backend**
   - Dacă este găsită o potrivire (confidence > threshold)
   - Se marchează quest-ul ca rezolvat în Firebase
   - Se actualizează scorul utilizatorului
   - Punctele = confidence score

6. **Afișare rezultat**
   - Modal cu succes/eșec
   - Detalii despre quest completat
   - Puncte câștigate

## Exemple de Utilizare

### Exemplu 1: Comparare Simplă

```typescript
import { compareImages } from '@/utils/gemini';

const result = await compareImages(
  'file://path/to/user/photo.jpg',
  'https://firebase.storage/reference/image.jpg',
  'Statuia Libertății din Timișoara'
);

console.log(result.isMatch);      // true/false
console.log(result.confidence);   // 85
console.log(result.reasoning);    // "Ambele imagini..."
```

### Exemplu 2: Submit Quest Image

```typescript
import { submitQuestImage } from '@/utils/firebase/imageQuest';

const result = await submitQuestImage(
  'file://photo.jpg',
  { lat: 45.7537, lng: 21.2257 },
  'user123'
);

if (result.success) {
  console.log(`Quest completat: ${result.quest.description}`);
  console.log(`Puncte: ${result.pointsEarned}`);
}
```

## Personalizare

### Ajustează distanța de căutare

În `utils/firebase/imageQuest.ts`:
```typescript
const MAX_QUEST_DISTANCE = 100; // Modifică în metri
```

### Modifică calculul punctelor

În `utils/firebase/imageQuest.ts`, funcția `submitQuestImage`:
```typescript
// Modifică formula
const pointsEarned = Math.round(comparisonResult.confidence * 1.5);
```

### Schimbă modelul Gemini

În `utils/gemini.ts`:
```typescript
// Folosește un model diferit
const model = genAI.getGenerativeModel({ 
  model: 'gemini-1.5-pro'  // sau 'gemini-pro-vision'
});
```

## Depanare

### Eroare: "Gemini API Key nu este configurat"
- Verifică că ai adăugat `GEMINI_API_KEY` în `.env`
- Asigură-te că ai rulat `npm install` după adăugarea cheii
- Restart development server: `npm start --reset-cache`

### Eroare: "Nu s-au putut compara imaginile"
- Verifică conexiunea la internet
- Verifică că API key-ul este valid
- Verifică că imaginile au format valid (JPEG/PNG)

### Quest-urile nu apar
- Verifică că ai quest-uri în colecția `imageQuests`
- Verifică că locația utilizatorului este în raza de căutare
- Verifică că quest-urile au coordonate corecte

### Imaginile nu se compară corect
- Asigură-te că `imageUrl` din quest este un URL valid
- Verifică că imaginea de referință este accesibilă
- Testează cu descrieri mai detaliate ale quest-urilor

## Limitări

- **Rată API**: Gemini API are limite de rate - verifică planul tău
- **Dimensiune imagine**: Imaginile foarte mari pot încetini procesarea
- **Acuratețe**: Gemini poate da fals pozitive/negative - ajustează threshold-ul
- **Cost**: Fiecare comparare consumă din quota API

## Îmbunătățiri Viitoare

- [ ] Cache pentru imagini de referință
- [ ] Batch processing pentru multiple quest-uri
- [ ] Feedback utilizator pentru îmbunătățirea modelului
- [ ] Statistici despre acuratețea comparațiilor
- [ ] Rate limiting local pentru a evita abuzul API

## Resurse

- [Gemini AI Documentation](https://ai.google.dev/docs)
- [Firebase Firestore](https://firebase.google.com/docs/firestore)
- [Expo Camera](https://docs.expo.dev/versions/latest/sdk/camera/)
- [React Native Maps](https://github.com/react-native-maps/react-native-maps)
