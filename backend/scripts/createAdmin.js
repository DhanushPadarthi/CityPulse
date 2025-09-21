const { initializeApp } = require('firebase/app');
const { getAuth, createUserWithEmailAndPassword } = require('firebase/auth');
const { getFirestore, doc, setDoc } = require('firebase/firestore');

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyD5pSRVFmj6rjpYpIyqiSAQ-nx_ltZ4k-k",
  authDomain: "issuesdb-536e2.firebaseapp.com",
  projectId: "issuesdb-536e2",
  storageBucket: "issuesdb-536e2.firebasestorage.app",
  messagingSenderId: "316434577281",
  appId: "1:316434577281:web:4379cb0d437f7fc6c07652"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function createAdminUser() {
  try {
    console.log('🔧 Creating admin user...');
    
    const adminEmail = 'admin@issuetracker.com';
    const adminPassword = 'admin123456';
    
    // Create user in Firebase Auth
    const userCredential = await createUserWithEmailAndPassword(auth, adminEmail, adminPassword);
    const user = userCredential.user;
    
    console.log('✅ Firebase Auth user created:', user.uid);
    
    // Create user profile in Firestore
    await setDoc(doc(db, 'Users', user.uid), {
      uid: user.uid,
      email: adminEmail,
      name: 'System Administrator',
      role: 'admin',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    
    console.log('✅ Admin user profile created in Firestore');
    console.log('🎯 Admin login credentials:');
    console.log('   Email: admin@issuetracker.com');
    console.log('   Password: admin123456');
    console.log('🚀 You can now log in to the admin panel!');
    
  } catch (error) {
    console.error('❌ Error creating admin user:', error);
    
    if (error.code === 'auth/email-already-in-use') {
      console.log('ℹ️  Admin user already exists. Use these credentials:');
      console.log('   Email: admin@issuetracker.com');
      console.log('   Password: admin123456');
    }
  }
}

// Run the script
createAdminUser();