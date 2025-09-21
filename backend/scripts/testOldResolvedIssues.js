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

async function createOldResolvedIssue() {
  console.log('🕒 Creating an old resolved issue to test auto-removal...');
  
  try {
    // Create an issue that was resolved 10 days ago (should not appear on map)
    const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
    const elevenDaysAgo = new Date(Date.now() - 11 * 24 * 60 * 60 * 1000);
    
    const oldResolvedIssue = {
      description: "Old resolved streetlight issue (should not appear on map)",
      severity: "medium",
      category: "utilities",
      status: "resolved", 
      reportedBy: "test@example.com",
      assignedTo: "staff@test.com",
      location: {
        address: "Test Area - Old Issue (Hidden)",
        coordinates: {
          lat: 28.6000,
          lng: 77.2000
        }
      },
      createdAt: elevenDaysAgo,
      updatedAt: tenDaysAgo, // Resolved 10 days ago
      priority: 2
    };
    
    const docRef = await addDoc(collection(db, 'Issues'), oldResolvedIssue);
    console.log(`✅ Created old resolved issue: ${docRef.id}`);
    console.log(`   This issue should NOT appear on the map (resolved ${Math.floor((Date.now() - tenDaysAgo.getTime()) / (24 * 60 * 60 * 1000))} days ago)`);
    
    // Also create a recently resolved issue (should appear on map)
    const yesterday = new Date(Date.now() - 1 * 24 * 60 * 60 * 1000);
    const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
    
    const recentResolvedIssue = {
      description: "Recently resolved drainage issue (should appear on map)",
      severity: "high",
      category: "infrastructure", 
      status: "resolved",
      reportedBy: "recent@example.com",
      assignedTo: "staff@test.com",
      location: {
        address: "Test Area - Recent Issue (Visible)",
        coordinates: {
          lat: 28.6100,
          lng: 77.2100
        }
      },
      createdAt: twoDaysAgo,
      updatedAt: yesterday, // Resolved yesterday
      priority: 4
    };
    
    const docRef2 = await addDoc(collection(db, 'Issues'), recentResolvedIssue);
    console.log(`✅ Created recent resolved issue: ${docRef2.id}`);
    console.log(`   This issue SHOULD appear on the map (resolved ${Math.floor((Date.now() - yesterday.getTime()) / (24 * 60 * 60 * 1000))} days ago)`);
    
    console.log('\n🧪 Test the map to verify:');
    console.log('   ✓ Old resolved issue (10+ days) should NOT appear');
    console.log('   ✓ Recent resolved issue (1 day) should appear with green marker');
    
  } catch (error) {
    console.error('❌ Error creating test issues:', error);
  }
  
  process.exit(0);
}

createOldResolvedIssue();