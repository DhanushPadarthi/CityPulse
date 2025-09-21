const { initializeApp } = require('firebase/app');
const { getFirestore, collection, getDocs } = require('firebase/firestore');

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
const db = getFirestore(app);

async function checkDatabase() {
  try {
    console.log('🔍 Checking Firestore database directly...');
    
    // Check Issues collection
    console.log('\n📋 Checking Issues collection:');
    const issuesSnapshot = await getDocs(collection(db, 'Issues'));
    console.log(`Found ${issuesSnapshot.size} issues`);
    
    if (issuesSnapshot.size > 0) {
      issuesSnapshot.forEach((doc) => {
        const data = doc.data();
        console.log(`  - Issue ${doc.id}: ${data.description?.substring(0, 50)}...`);
        console.log(`    Status: ${data.status}, Severity: ${data.severity}`);
      });
    }
    
    // Check Staff collection  
    console.log('\n👥 Checking Staff collection:');
    const staffSnapshot = await getDocs(collection(db, 'Staff'));
    console.log(`Found ${staffSnapshot.size} staff members`);
    
    if (staffSnapshot.size > 0) {
      staffSnapshot.forEach((doc) => {
        const data = doc.data();
        console.log(`  - Staff ${doc.id}: ${data.name} (${data.department})`);
        console.log(`    Status: ${data.status}, Active: ${data.isActive}`);
      });
    }
    
    // Check Users collection
    console.log('\n👤 Checking Users collection:');
    const usersSnapshot = await getDocs(collection(db, 'Users'));
    console.log(`Found ${usersSnapshot.size} users`);
    
    if (usersSnapshot.size > 0) {
      usersSnapshot.forEach((doc) => {
        const data = doc.data();
        console.log(`  - User ${doc.id}: ${data.email} (${data.role})`);
      });
    }
    
  } catch (error) {
    console.error('❌ Error checking database:', error);
  }
}

checkDatabase();