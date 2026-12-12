import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged }
  from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
import { getFirestore, doc, getDocFromServer } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';

const app = initializeApp({
  apiKey: 'AIzaSyCHgS6RjgRe55bHnQRZoAYrb9oSUEj-Q40',
  authDomain: 'para-fany.firebaseapp.com',
  projectId: 'para-fany',
  messagingSenderId: '713506375223',
  appId: '1:713506375223:web:420dabaf199ddbce25a1b2'
});
const auth = getAuth(app);
const db = getFirestore(app);
const google = new GoogleAuthProvider();
google.setCustomParameters({ prompt: 'select_account' });

export function enter() {
  return signInWithPopup(auth, google);
}

export function leave() {
  return signOut(auth);
}

export function watchProfile(onProfile, onError) {
  let revision = 0;
  return onAuthStateChanged(auth, async user => {
    const current = ++revision;
    onProfile(null);
    if (!user) return;
    try {
      const email = user.email?.trim().toLowerCase();
      if (!email || !user.emailVerified) throw new Error('Elige una cuenta de Google con correo verificado.');
      const profile = await getDocFromServer(doc(db, 'miembros', email));
      const name = profile.data()?.nombre;
      if (!['Marcos', 'Fany'].includes(name)) throw new Error('Esa cuenta no tiene perfil en el diario.');
      if (current === revision && auth.currentUser?.uid === user.uid) onProfile(name);
    } catch (error) {
      if (current !== revision || auth.currentUser?.uid !== user.uid) return;
      await signOut(auth);
      onError(error);
    }
  }, onError);
}
