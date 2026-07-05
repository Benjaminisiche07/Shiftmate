#!/usr/bin/env node

const admin = require('firebase-admin');

async function main() {
  const email = process.argv[2];
  if (!email) {
    console.error('Usage: node scripts/grant-premium.cjs <email>');
    process.exit(1);
  }

  if (admin.apps.length === 0) {
    // Uses GOOGLE_APPLICATION_CREDENTIALS or other ADC mechanisms.
    admin.initializeApp({
      credential: admin.credential.applicationDefault(),
    });
  }

  const user = await admin.auth().getUserByEmail(email);
  const uid = user.uid;

  const db = admin.firestore();
  const companiesSnap = await db.collection('companies').where('ownerId', '==', uid).get();

  if (companiesSnap.empty) {
    console.error(
      `No companies found with ownerId == uid for ${email}.\n` +
        'If you are signed in as an employee (not owner), run this after signing in as the business owner account, or grant premium by updating the company document directly in Firestore.'
    );
    process.exit(2);
  }

  const batch = db.batch();
  const updatedIds = [];

  companiesSnap.forEach((doc) => {
    updatedIds.push(doc.id);
    batch.update(doc.ref, {
      subscriptionStatus: 'premium',
      subscriptionPlan: 'dev_grant',
      subscriptionGrantedTo: email,
      subscriptionGrantedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  });

  await batch.commit();

  console.log(`Granted premium to ${email} (uid: ${uid}) for companies: ${updatedIds.join(', ')}`);
}

main().catch((err) => {
  console.error('Failed to grant premium:', err);
  process.exit(1);
});
