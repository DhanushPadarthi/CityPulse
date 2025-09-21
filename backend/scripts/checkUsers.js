const { initializeApp } = require('firebase/app');
const { getFirestore, collection, getDocs, doc, getDoc } = require('firebase/firestore');

// Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyAIDZlE_k1yMNBI6NCAO-kELJB5AlSaapM",
  authDomain: "issuesdb-536e2.firebaseapp.com",
  projectId: "issuesdb-536e2",
  storageBucket: "issuesdb-536e2.firebasestorage.app",
  messagingSenderId: "500270127739",
  appId: "1:500270127739:web:1e0f51be971e9b6e4b20de"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function checkUsers() {
  console.log('🔍 Checking Users collection in Firestore...\n');
  
  try {
    // Check all documents in Users collection
    const usersSnapshot = await getDocs(collection(db, 'Users'));
    
    if (usersSnapshot.empty) {
      console.log('❌ No users found in Users collection');
    } else {
      console.log(`✅ Found ${usersSnapshot.size} users in Users collection:`);
      
      usersSnapshot.forEach((doc) => {
        const data = doc.data();
        console.log(`\n📄 Document ID: ${doc.id}`);
        console.log(`   Email: ${data.email}`);
        console.log(`   Name: ${data.name}`);
        console.log(`   Role: ${data.role}`);
        console.log(`   Active: ${data.isActive}`);
        console.log(`   UID: ${data.uid}`);
      });
    }

    // Specifically check for admin user by known UIDs
    const adminUIDs = ['bQBwliH0lgfw23D1DQPy5QUPNAX2'];
    
    console.log('\n🔍 Checking specific admin UID documents...');
    for (const uid of adminUIDs) {
      try {
        const adminDoc = await getDoc(doc(db, 'Users', uid));
        if (adminDoc.exists()) {
          console.log(`✅ Admin document exists for UID: ${uid}`);
          console.log(`   Data:`, adminDoc.data());
        } else {
          console.log(`❌ No document found for admin UID: ${uid}`);
        }
      } catch (error) {
        console.log(`❌ Error checking admin UID ${uid}:`, error.message);
      }
    }
    
  } catch (error) {
    console.error('❌ Error checking users:', error);
  }
  
  process.exit(0);
}

checkUsers();