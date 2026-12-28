/* Shared by the main page and /admin. */

/* Firebase web settings. These are public by design; firestore.rules is what protects the data. */
const firebaseConfig = {
  apiKey: "AIzaSyCHffENdth02_a6H_22ne1mN1EvqnMpi8w",
  authDomain: "dogs-901.firebaseapp.com",
  projectId: "dogs-901",
  storageBucket: "dogs-901.firebasestorage.app",
  messagingSenderId: "968552281063",
  appId: "1:968552281063:web:2f5d60c84dfe26288ec342"
};

/* The agreement. If you change the wording, change VERSION too. */
export const VERSION = "2026-12-28";
export const TERMS = `DOGS 901 CARE AGREEMENT AND RELEASE OF LIABILITY

Please read carefully. By signing, you give up certain legal rights, including the right to sue in many situations.

1. Who this covers. This agreement is between you, the dog owner or the owner's authorized agent, and Dogs 901, including its owner, employees, helpers and agents ("Dogs 901"). It covers every dog you leave with Dogs 901 and all care provided, now and in the future, including daytime care, overnight stays, visits, walks and transportation ("Care").

2. Risks you accept. You understand that caring for dogs involves risks that cannot be fully prevented. These include illness, parasites, injury, bites, fights or rough play with other animals, escape, loss, theft, allergic reactions, accidents, worsening of existing conditions, and death. You choose Care knowing these risks and voluntarily accept them.

3. Release of liability. By signing this agreement, I hereby agree that Dogs 901 is not responsible for anything that may happen to my dog while in their care. To the fullest extent permitted by law, I release Dogs 901 from all claims, losses, costs and damages arising from Care, INCLUDING THOSE CAUSED BY THE ORDINARY NEGLIGENCE OF DOGS 901.

4. What is not released. This agreement does not release liability that the law does not allow to be released, such as liability for gross negligence, recklessness or intentional wrongdoing where applicable.

5. Your promises about your dog. You confirm that you own the dog or have authority to sign for it; that its vaccinations required by law are current; and that you have told, and will keep telling, Dogs 901 about any illness, injury, medication, allergy, special need, or history of biting, aggression or escape.

6. Veterinary care. If your dog appears ill or injured, Dogs 901 will make a reasonable effort to contact you. If you cannot be reached in time, you authorize Dogs 901 to seek veterinary care it reasonably believes is needed. You are responsible for all veterinary and related costs.

7. Harm caused by your dog. To the fullest extent permitted by law, you are responsible for injury or damage your dog causes to people, animals or property, and you will reimburse Dogs 901 for resulting claims and reasonable costs, except to the extent caused by Dogs 901's gross negligence or intentional wrongdoing.

8. Belongings. Dogs 901 is not responsible for lost, damaged or worn items left with your dog.

9. Electronic signature. You agree to sign and receive this agreement electronically, and that your electronic signature has the same effect as one on paper. You can download a copy from your account. You may instead ask Dogs 901 for a paper agreement before signing. To view and keep a copy, you need a current web browser and a way to save files.

10. General terms. This agreement stays in effect for all future Care unless replaced or ended in writing. Ending it does not affect Care already provided. Pennsylvania law governs it. If any part cannot be enforced, the rest remains in effect. This is the full agreement about the subjects it covers.

By signing, I confirm that I have read this agreement, had the chance to ask questions and seek legal advice, understand it, and sign it voluntarily.`;

export const $ = id => document.getElementById(id);

export async function connect() {
  const cdn = "https://www.gstatic.com/firebasejs/10.14.1/firebase-";
  const [app, auth, store] = await Promise.all(["app", "auth", "firestore"].map(m => import(cdn + m + ".js")));
  const a = app.initializeApp(firebaseConfig);
  const fb = { ...auth, ...store, auth: auth.getAuth(a), db: store.getFirestore(a) };
  await fb.auth.authStateReady();
  return fb;
}

const problems = {
  "auth/configuration-not-found": "Accounts aren’t open yet. Please check back soon.",
  "auth/operation-not-allowed": "Accounts aren’t open yet. Please check back soon.",
  "auth/email-already-in-use": "That email already has an account. Go back and log in.",
  "auth/invalid-credential": "That email and password don’t match an account.",
  "auth/wrong-password": "That email and password don’t match an account.",
  "auth/user-not-found": "That email and password don’t match an account.",
  "auth/weak-password": "Please choose a stronger password.",
  "auth/invalid-email": "Please check the email address.",
  "auth/too-many-requests": "Too many tries. Please wait a few minutes.",
  "auth/network-request-failed": "Couldn’t connect. Check your internet and try again.",
  "permission-denied": "You don’t have access to do that."
};
export const explain = e => { console.error(e); return problems[e.code] || "Something went wrong. Please try again."; };

/* One action at a time, with buttons off while it runs. */
export function runner(root, say) {
  let busy = false;
  return async job => {
    if (busy) return;
    busy = true; say("Working…", true);
    const buttons = [...root.querySelectorAll("button:not(.keep)")].filter(b => !b.disabled);
    buttons.forEach(b => b.disabled = true);
    try { if (await job() !== "said") say(""); } catch (e) { say(explain(e)); }
    buttons.forEach(b => b.disabled = false);
    busy = false;
  };
}

export const when = t => t ? t.toDate().toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "";
export const safeSignature = s => /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(s) ? s : "";

export function downloadAgreement(r) {
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const page = `<!DOCTYPE html><meta charset="utf-8"><title>Signed Dogs 901 agreement</title><body style="max-width:720px;margin:40px auto;padding:0 20px;font:16px/1.5 Arial"><div style="white-space:pre-wrap">${esc(r.text)}</div><p>☑ I understand this contract to its fullest extent, and I agree that I am over the age of 18.</p><p><b>${esc(r.name)}</b><br>${esc(r.email)}<br>Signed ${esc(r.signedAt.toDate().toString())}<br>Agreement version ${esc(r.version)}</p><img alt="Signature" style="max-width:100%" src="${esc(safeSignature(r.signature))}">`;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([page], { type: "text/html" })); a.download = "dogs-901-agreement.html"; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/* Shows one customer's conversation with Dogs 901 and keeps it up to date. Returns a function that stops it. */
export function openChat(fb, { uid, me, name, admin, box, form, input, say }) {
  const thread = fb.doc(fb.db, "threads", uid), messages = fb.collection(thread, "messages");
  box.textContent = "Loading…";
  const stop = fb.onSnapshot(fb.query(messages, fb.orderBy("at"), fb.limitToLast(200)), snap => {
    box.replaceChildren(...snap.docs.map(d => {
      const m = d.data({ serverTimestamps: "estimate" }), el = document.createElement("div"), by = document.createElement("small");
      el.className = "bubble" + (m.admin === admin ? " mine" : "");
      by.textContent = (m.admin ? m.name + " (Dogs 901)" : admin ? "Customer" : "You") + " · " + when(m.at);
      el.append(by, m.text);
      return el;
    }));
    if (snap.empty) box.textContent = "No messages yet.";
    box.scrollTop = box.scrollHeight;
  }, e => { console.error(e); box.textContent = "Messages couldn’t load. Please refresh and try again."; });
  form.onsubmit = async e => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    const button = form.querySelector("button");
    button.disabled = true; say("");
    try {
      const at = fb.serverTimestamp(), batch = fb.writeBatch(fb.db);
      batch.set(fb.doc(messages), { from: me, name, admin, text, at });
      batch.set(thread, { last: text.slice(0, 100), at, waiting: !admin });
      await batch.commit();
      input.value = "";
    } catch (err) { console.error(err); say("Your message didn’t send. Please try again."); }
    button.disabled = false;
  };
  return () => { stop(); form.onsubmit = e => e.preventDefault(); box.textContent = ""; input.value = ""; };
}
