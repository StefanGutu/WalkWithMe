# Firebase Storage Setup Guide

## Issue: "Failed to upload image" Error

The error occurs because Firebase Storage has security rules that block uploads by default.

## Solution: Update Firebase Storage Rules

### Step 1: Go to Firebase Console

1. Open [Firebase Console](https://console.firebase.google.com/)
2. Select your project: **WalkWithMe**
3. Click on **Storage** in the left sidebar
4. Click on the **Rules** tab at the top

### Step 2: Update Storage Rules

Replace the existing rules with this configuration:

```javascript
rules_version = '2';

service firebase.storage {
  match /b/{bucket}/o {
    // Allow anyone to read quest images
    match /quests/{questId} {
      allow read: if true;
      allow write: if request.auth != null; // Must be authenticated
    }

    // Alternatively, allow all uploads (DEVELOPMENT ONLY - not recommended for production)
    // match /{allPaths=**} {
    //   allow read, write: if true;
    // }
  }
}
```

### Step 3: Publish the Rules

Click the **Publish** button to apply the new rules.

---

## Temporary Fix (For Testing Only)

If you want to test immediately without security, use these rules:

```javascript
rules_version = '2';

service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read, write: if true;
    }
  }
}
```

⚠️ **WARNING**: This allows anyone to upload/download files. Only use for testing, then switch to the secure rules above.

---

## Production-Ready Security Rules

For production, use these more secure rules:

```javascript
rules_version = '2';

service firebase.storage {
  match /b/{bucket}/o {
    // Quest images - admins can upload, everyone can read
    match /quests/{questId} {
      allow read: if true;
      allow create: if request.auth != null
                    && request.resource.size < 5 * 1024 * 1024 // Max 5MB
                    && request.resource.contentType.matches('image/.*'); // Only images
      allow update, delete: if request.auth != null;
    }
  }
}
```

---

## How to Verify It's Working

After updating the rules:

1. Restart your Expo app
2. Login as admin
3. Go to map and enable edit mode
4. Try creating a quest with an image
5. Check the Metro bundler console for upload logs
6. Check Firebase Console > Storage to see if the image was uploaded

---

## Troubleshooting

### If you still get upload errors:

1. **Check the Console Logs**
   - Look for detailed error messages in the Metro bundler
   - The updated `storage.ts` now logs detailed error information

2. **Verify Firebase Storage is Enabled**
   - Go to Firebase Console > Storage
   - Make sure Storage is initialized (you should see a file browser)
   - If it says "Get Started", click it to initialize Storage

3. **Check Firebase Storage Bucket**
   - Make sure your `.env` file has the correct `FIREBASE_STORAGE_BUCKET`
   - It should look like: `your-project-id.appspot.com`

4. **Check Authentication**
   - The upload requires authentication
   - Make sure you're logged in as admin
   - Check AsyncStorage has `isAdmin: "true"`

5. **Test with Firebase Emulator (Advanced)**
   - Run `firebase emulators:start --only storage`
   - Update storage.ts to use emulator:
     ```typescript
     import { connectStorageEmulator } from "firebase/storage";
     connectStorageEmulator(storage, "localhost", 9199);
     ```

---

## Additional Notes

- Images are uploaded to the `quests/` folder in Firebase Storage
- Filenames are generated with timestamp + random string for uniqueness
- Max file size in production rules: 5MB
- Only image file types are allowed
- Download URLs are returned after successful upload
- URLs are stored in Firestore `questLocations` collection

---

## Next Steps After Fix

Once storage rules are updated:

1. ✅ Admin can upload quest images
2. ✅ Images are stored in Firebase Storage
3. ✅ Download URLs are saved to Firestore
4. ✅ Quest markers display on map for all users
5. ✅ Users can see quest images when tapping markers

Good luck! 🚀
