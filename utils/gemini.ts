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
 * Detectează tipul MIME al unei imagini din base64
 */
const detectImageMimeType = (base64: string): string => {
  // Verifică primii bytes din base64 (magic numbers)
  const signatures: Record<string, string> = {
    '/9j/': 'image/jpeg',
    'iVBORw0KGgo': 'image/png',
    'R0lGOD': 'image/gif',
    'UklGR': 'image/webp',
    'Qk': 'image/bmp'
  };

  for (const [signature, mimeType] of Object.entries(signatures)) {
    if (base64.startsWith(signature)) {
      return mimeType;
    }
  }

  // Default la JPEG dacă nu putem detecta
  console.warn('⚠️ [detectImageMimeType] Could not detect image type, defaulting to image/jpeg');
  console.warn('⚠️ [detectImageMimeType] First 20 chars of base64:', base64.substring(0, 20));
  return 'image/jpeg';
};

/**
 * Validează că un string base64 este valid și reprezintă o imagine
 */
const validateBase64Image = (base64: string): { isValid: boolean; error?: string; mimeType?: string } => {
  try {
    // 1. Verifică că nu e gol
    if (!base64 || base64.trim().length === 0) {
      return { isValid: false, error: 'Base64 string is empty' };
    }

    // 2. Curăță base64-ul (elimină spațiile și line breaks)
    const cleanBase64 = base64.replace(/\s/g, '');

    // 3. Verifică lungimea minimă (o imagine mică ar avea măcar câteva KB)
    if (cleanBase64.length < 100) {
      return { isValid: false, error: 'Base64 string too short to be a valid image' };
    }

    // 4. Verifică caracterele valide base64
    const base64Regex = /^[A-Za-z0-9+/=]+$/;
    if (!base64Regex.test(cleanBase64)) {
      return { isValid: false, error: 'Base64 contains invalid characters' };
    }

    // 5. Verifică lungimea (trebuie să fie multiplu de 4 după adăugarea padding-ului)
    const paddedLength = Math.ceil(cleanBase64.length / 4) * 4;
    const paddedBase64 = cleanBase64.padEnd(paddedLength, '=');

    // 6. Detectează tipul imaginii
    const mimeType = detectImageMimeType(cleanBase64);

    // 7. Verifică signature-ul imaginii
    const validSignatures = ['/9j/', 'iVBORw0KGgo', 'R0lGOD', 'UklGR', 'Qk'];
    const hasValidSignature = validSignatures.some(sig => cleanBase64.startsWith(sig));

    if (!hasValidSignature) {
      console.warn('⚠️ [validateBase64Image] Base64 does not start with known image signature');
      console.warn('⚠️ [validateBase64Image] First 20 chars:', cleanBase64.substring(0, 20));
      // Nu eșuăm validarea, dar afișăm warning
    }

    console.log('✅ [validateBase64Image] Validation passed');
    console.log('📊 [validateBase64Image] Base64 length:', cleanBase64.length);
    console.log('🎨 [validateBase64Image] Detected MIME type:', mimeType);

    return { isValid: true, mimeType };
  } catch (error) {
    return { isValid: false, error: `Validation error: ${error}` };
  }
};

/**
 * Convertește URI-ul imaginii în format base64
 */
const imageToBase64 = async (imageUri: string): Promise<{ data: string; mimeType: string }> => {
  try {
    console.log('📄 [imageToBase64] Converting image to base64, URI:', imageUri);
    const file = new File(imageUri);
    let base64 = await file.base64();

    // Curăță base64-ul de orice spații sau caractere speciale
    base64 = base64.replace(/\s/g, '');

    console.log('✅ [imageToBase64] Conversion successful, length:', base64.length);

    // Validează base64-ul
    const validation = validateBase64Image(base64);
    if (!validation.isValid) {
      throw new Error(`Invalid base64 image: ${validation.error}`);
    }

    const mimeType = validation.mimeType || 'image/jpeg';
    console.log('🎨 [imageToBase64] Detected MIME type:', mimeType);

    return { data: base64, mimeType };
  } catch (error) {
    console.error('❌ [imageToBase64] Error converting image to base64:', error);
    console.error('❌ [imageToBase64] URI was:', imageUri);
    throw new Error('Nu s-a putut procesa imaginea');
  }
};

/**
 * Descarcă imagine de la un URL și o convertește în base64
 */
const downloadImageToBase64 = async (imageUrl: string): Promise<{ data: string; mimeType: string }> => {
  try {
    console.log('🌐 [downloadImageToBase64] Fetching image from URL:', imageUrl);
    const response = await fetch(imageUrl);
    console.log('📡 [downloadImageToBase64] Fetch response status:', response.status);

    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.status} ${response.statusText}`);
    }

    const blob = await response.blob();
    console.log('📦 [downloadImageToBase64] Blob received, size:', blob.size, 'type:', blob.type);

    // Verifică că blob-ul are dimensiune validă
    if (blob.size === 0) {
      throw new Error('Downloaded image is empty (0 bytes)');
    }

    // Verifică că este un tip de imagine valid
    if (!blob.type.startsWith('image/')) {
      console.warn('⚠️ [downloadImageToBase64] Blob type is not an image:', blob.type);
    }

    const base64Data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        // Elimină prefixul "data:image/jpeg;base64," și curăță string-ul
        const base64Data = base64String.split(',')[1].replace(/\s/g, '');
        console.log('✅ [downloadImageToBase64] Image converted to base64, length:', base64Data.length);
        resolve(base64Data);
      };
      reader.onerror = (error) => {
        console.error('❌ [downloadImageToBase64] FileReader error:', error);
        reject(error);
      };
      reader.readAsDataURL(blob);
    });

    // Validează base64-ul
    const validation = validateBase64Image(base64Data);
    if (!validation.isValid) {
      throw new Error(`Downloaded image has invalid base64: ${validation.error}`);
    }

    // Folosește tipul MIME din blob sau cel detectat
    const mimeType = blob.type || validation.mimeType || 'image/jpeg';
    console.log('🎨 [downloadImageToBase64] Final MIME type:', mimeType);
    console.log('📊 [downloadImageToBase64] Image size:', blob.size, 'bytes');

    return { data: base64Data, mimeType };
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

    // Folosește modelul Gemini 1.5 Flash pentru vision
    console.log('🔧 [compareImages] Initializing Gemini model...');
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    // Convertește ambele imagini în base64
    console.log('🔄 [compareImages] Converting user image to base64...');
    const userImage = await imageToBase64(userImageUri);
    console.log('✅ [compareImages] User image converted, length:', userImage.data.length);
    console.log('🎨 [compareImages] User image MIME type:', userImage.mimeType);

    // Descarcă și convertește imaginea de referință
    let referenceImage: { data: string; mimeType: string };
    if (referenceImageUrl.startsWith('http')) {
      console.log('🌐 [compareImages] Downloading reference image from URL...');
      referenceImage = await downloadImageToBase64(referenceImageUrl);
      console.log('✅ [compareImages] Reference image downloaded and converted, length:', referenceImage.data.length);
      console.log('🎨 [compareImages] Reference image MIME type:', referenceImage.mimeType);
    } else {
      console.log('📁 [compareImages] Converting local reference image to base64...');
      referenceImage = await imageToBase64(referenceImageUrl);
      console.log('✅ [compareImages] Reference image converted, length:', referenceImage.data.length);
      console.log('🎨 [compareImages] Reference image MIME type:', referenceImage.mimeType);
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
    console.log('📊 [compareImages] Request details:');
    console.log('   - Reference image size:', referenceImage.data.length, 'chars, type:', referenceImage.mimeType);
    console.log('   - User image size:', userImage.data.length, 'chars, type:', userImage.mimeType);

    try {
      // Generează răspunsul cu ambele imagini (folosind tipul MIME corect detectat)
      const result = await model.generateContent([
        prompt,
        {
          inlineData: {
            data: referenceImage.data,
            mimeType: referenceImage.mimeType,
          },
        },
        {
          inlineData: {
            data: userImage.data,
            mimeType: userImage.mimeType,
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
    } catch (apiError: any) {
      console.error('❌ [compareImages] Gemini API Error:', apiError);
      
      if (apiError.message?.includes('400')) {
        console.error('❌ [compareImages] Bad Request - likely invalid image data');
        console.error('❌ [compareImages] Check image sizes and formats:');
        console.error('   - Reference image:', referenceImage.data.length, 'chars, type:', referenceImage.mimeType);
        console.error('   - User image:', userImage.data.length, 'chars, type:', userImage.mimeType);
        throw new Error('Imaginea nu are un format valid pentru procesare. Te rog încearcă cu o altă imagine.');
      }
      
      if (apiError.message?.includes('404')) {
        console.error('❌ [compareImages] Model not found - check model name');
        throw new Error('Modelul AI nu este disponibil. Te rog încearcă mai târziu.');
      }
      
      throw apiError;
    }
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
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const image = await imageToBase64(imageUri);

    const prompt = `Descrie obiectele principale, monumentele sau subiectele vizibile în această imagine.
Fii concis și concentrează-te pe elementele cele mai importante.`;

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: image.data,
          mimeType: image.mimeType,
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
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const image = await imageToBase64(imageUri);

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
          data: image.data,
          mimeType: image.mimeType,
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
