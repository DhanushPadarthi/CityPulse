const { initializeApp } = require('firebase/app');
const { getFirestore, collection, addDoc } = require('firebase/firestore');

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

async function createTestStaffUser() {
  console.log('👤 Creating test staff user...');
  
  try {
    // Note: In production, passwords should be properly hashed
    // For demo purposes, using plain text (backend will handle hashing)
    const staffUser = {
      email: 'staff@test.com',
      password: 'staff123', // Will be hashed by backend auth system
      name: 'Test Staff Member', 
      role: 'staff',
      isActive: true,
      createdAt: new Date().toISOString()
    };
    
    const docRef = await addDoc(collection(db, 'Users'), staffUser);
    console.log(`✅ Created staff user: ${staffUser.email} (ID: ${docRef.id})`);
    console.log(`📝 Login credentials:`);
    console.log(`   Email: ${staffUser.email}`);
    console.log(`   Password: staff123`);
    console.log(`   Role: ${staffUser.role}`);
    console.log(`\n⚠️  Note: Password will be hashed when user first logs in through the auth system`);
    
  } catch (error) {
    console.error('❌ Error creating staff user:', error);
  }
  
  process.exit(0);
}

createTestStaffUser();