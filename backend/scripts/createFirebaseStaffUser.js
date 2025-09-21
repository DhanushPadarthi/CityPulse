const { initializeApp } = require('firebase/app');
const { getAuth, createUserWithEmailAndPassword } = require('firebase/auth');
const { getFirestore, doc, setDoc } = require('firebase/firestore');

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
const auth = getAuth(app);
const db = getFirestore(app);

async function createFirebaseStaffUser() {
  console.log('👤 Creating Firebase Auth + Firestore staff user...');
  
  try {
    const email = 'staff@test.com';
    const password = 'staff123';
    
    // Create Firebase Auth user
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const firebaseUser = userCredential.user;
    
    console.log(`✅ Created Firebase Auth user: ${firebaseUser.uid}`);
    
    // Create Firestore document
    const userData = {
      uid: firebaseUser.uid,
      email: firebaseUser.email,
      name: 'Test Staff Member',
      role: 'staff',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    await setDoc(doc(db, 'Users', firebaseUser.uid), userData);
    console.log(`✅ Created Firestore document for: ${userData.email}`);
    
    console.log(`\n📝 Login credentials:`);
    console.log(`   Email: ${email}`);
    console.log(`   Password: ${password}`);
    console.log(`   Role: ${userData.role}`);
    console.log(`   UID: ${firebaseUser.uid}`);
    
  } catch (error) {
    if (error.code === 'auth/email-already-in-use') {
      console.log('⚠️  Email already exists in Firebase Auth');
      console.log('   Try logging in with: staff@test.com / staff123');
    } else {
      console.error('❌ Error creating staff user:', error);
    }
  }
  
  process.exit(0);
}

createFirebaseStaffUser();