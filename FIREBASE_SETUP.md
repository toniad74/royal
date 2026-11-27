# Configuració de Firebase per a 40x20 Royale

Aquesta aplicació funciona **immediatament en Mode Local** (amb sincronització multipestanya per fer proves) i està 100 % preparada per connectar-se a **Firebase Firestore** per sincronitzar en temps real múltiples mòbils, tauletes i pantalles al pavelló.

## Pas 1: Crear un projecte a Firebase (2 minuts)
1. Entra a [Firebase Console](https://console.firebase.google.com/) i prem **Afegeix un projecte**.
2. Posa-li un nom (ex. `40x20-royale`) i crea el projecte.
3. Al menú esquerre entra a **Compilació → Firestore Database** i prem **Crea una base de dades**.
4. Tria **Comença en mode de prova** i selecciona la regió més propera (ex. `europe-west1`).

## Pas 2: Obtenir les credencials web
1. A la pàgina principal del projecte, prem la icona **`</>` (Web)** per registrar una aplicació web.
2. Copia l'objecte `firebaseConfig` (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`).

## Pas 3: Connectar amb l'aplicació (2 opcions)

### Opció A — Des de la mateixa aplicació (més ràpida)
1. Obre l'aplicació i prem el botó **Mode Local · Connectar Firebase** a la cantonada superior dreta.
2. Enganxa les dades de `firebaseConfig` (pots enganxar el bloc sencer o omplir els camps) i prem **Desar i connectar**.

### Opció B — Fitxer `.env` (recomanada per desplegar)
1. Copia `.env.example` a `.env`.
2. Omple les variables `VITE_FIREBASE_*` amb els teus valors.
3. Reinicia el servidor (`npm run dev`) o torna a compilar (`npm run build`).

## Regles de Firestore recomanades
A **Firestore Database → Regles**, pots fer servir aquestes regles bàsiques per permetre partides per codi de sala:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /rooms/{roomId} {
      allow read, write: if true;
      match /events/{eventId} {
        allow read, write: if true;
      }
    }
  }
}
```
> Nota: Per a un club amb diversos equips en producció, es recomana afegir autenticació anònima de Firebase o restringir-ho per data de caducitat.
