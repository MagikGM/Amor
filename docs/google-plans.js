import {
  getFirestore, collection, doc, addDoc, runTransaction, serverTimestamp, onSnapshot
} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';

const initialPlans = [
  ['helado', 'Un helado y una caminata'],
  ['pizza', 'Noche de pizza hecha por nosotros'],
  ['foto', 'Volver al lugar de nuestra primera foto']
];

export function connectPlans(name, onChange, onError) {
  const db = getFirestore();
  const tickets = collection(db, 'citas');
  const selection = doc(db, 'estado', 'cita');
  let active = true, seeding = false, plans = null, selected = null, selectionReady = false;
  const newTicket = title => ({title, done:false, autor:name, creada:serverTimestamp()});

  function emit() {
    if (active && plans !== null && selectionReady) onChange(plans, selected);
  }
  function report(error) {
    if (active) onError(error);
  }
  async function seed() {
    seeding = true;
    const refs = initialPlans.map(([id]) => doc(tickets,id));
    await runTransaction(db, async tx => {
      const existing = await Promise.all(refs.map(ref => tx.get(ref)));
      existing.forEach((s,i) => {
        if (!s.exists()) tx.set(refs[i],newTicket(initialPlans[i][1]));
      });
    });
  }

  const stopTickets = onSnapshot(tickets,{includeMetadataChanges:true},snapshot => {
    if (!active || snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return;
    if (snapshot.empty && !seeding) {seed().catch(report);return;}
    plans = snapshot.docs.map(d => ({...d.data(),id:d.id})).sort((a,b) =>
      (b.creada?.toMillis?.()??0)-(a.creada?.toMillis?.()??0) || a.id.localeCompare(b.id));
    emit();
  },report);
  const stopSelection = onSnapshot(selection,{includeMetadataChanges:true},snapshot => {
    if (!active || snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return;
    selected = snapshot.data()?.id || null;
    selectionReady = true; emit();
  },report);
  return {
    stop() {active = false; stopTickets(); stopSelection();},
    async add(title) {
      const text = title.trim();
      if (!text || text.length > 100) throw Error('Escribe un plan de entre 1 y 100 caracteres.');
      await addDoc(tickets,newTicket(text));
    },
    async pick() {
      const pending = (plans || []).filter(p => !p.done);
      if (!pending.length) throw Error('Agrega un plan para sacar un boleto.');
      await runTransaction(db, async tx => {
        const last = (await tx.get(selection)).data()?.id;
        const pool = pending.length > 1 ? pending.filter(p => p.id !== last) : pending;
        const id = pool[Math.floor(Math.random()*pool.length)].id;
        const ticket = await tx.get(doc(tickets,id));
        if (!ticket.exists() || ticket.data().done) throw Error('Ese plan ya se completó. Vuelve a sacar un boleto.');
        tx.set(selection,{id});
      });
    },
    async complete(id) {
      const ref = doc(tickets,id);
      await runTransaction(db, async tx => {
        const ticket = await tx.get(ref);
        if (!ticket.exists()) throw Error('No se encontró ese boleto.');
        if (!ticket.data().done) tx.update(ref,{done:true});
      });
    }
  };
}
