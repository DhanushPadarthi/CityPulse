const { initializeApp } = require('firebase/app');
const { getFirestore, collection, addDoc, setDoc, doc } = require('firebase/firestore');
const { getAuth, createUserWithEmailAndPassword } = require('firebase/auth');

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
const auth = getAuth(app);

const sampleIssues = [
  {
    description: "Water pipe burst on Main Street causing flooding",
    severity: "critical",
    status: "pending",
    category: "utilities",
    location: {
      lat: 28.6139,
      lng: 77.2090,
      address: "Main Street, Connaught Place, New Delhi"
    },
    isEmergency: true,
    createdAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(), // 10 minutes ago
    updatedAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
    reportedBy: "citizen@example.com",
    priority: 1
  },
  {
    description: "Street light not working on Highway 101",
    severity: "medium",
    status: "in_progress",
    category: "infrastructure",
    location: {
      lat: 28.6292,
      lng: 77.2337,
      address: "Highway 101, India Gate Area, New Delhi"
    },
    isEmergency: false,
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
    updatedAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    reportedBy: "resident@example.com",
    assignedTo: "staff001",
    priority: 3
  },
  {
    description: "Large pothole on Ring Road causing traffic issues",
    severity: "high",
    status: "pending",
    category: "infrastructure",
    location: {
      lat: 28.6448,
      lng: 77.2167,
      address: "Ring Road, Karol Bagh, New Delhi"
    },
    isEmergency: false,
    createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(), // 4 hours ago
    updatedAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
    reportedBy: "commuter@example.com",
    priority: 2
  },
  {
    description: "Garbage not collected for 3 days in residential area",
    severity: "medium",
    status: "resolved",
    category: "environment",
    location: {
      lat: 28.5355,
      lng: 77.3910,
      address: "Sector 18, Noida, Uttar Pradesh"
    },
    isEmergency: false,
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
    updatedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    reportedBy: "resident2@example.com",
    assignedTo: "staff002",
    priority: 4,
    resolvedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
  },
  {
    description: "Broken traffic signal at major intersection",
    severity: "high",
    status: "in_progress",
    category: "safety",
    location: {
      lat: 28.6289,
      lng: 77.2065,
      address: "Rajiv Chowk, Connaught Place, New Delhi"
    },
    isEmergency: false,
    createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(), // 6 hours ago
    updatedAt: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
    reportedBy: "traffic@example.com",
    assignedTo: "staff003",
    priority: 2
  }
];

const sampleStaff = [
  {
    id: "staff001",
    userId: "user_staff_001",
    name: "Rajesh Kumar",
    email: "rajesh.kumar@admin.gov",
    phone: "+91-9876543210",
    department: "utilities",
    status: "busy",
    location: {
      lat: 28.6292,
      lng: 77.2337,
      area: "India Gate Area"
    },
    workload: {
      current: 2,
      maximum: 5
    },
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "staff002",
    userId: "user_staff_002", 
    name: "Priya Sharma",
    email: "priya.sharma@admin.gov",
    phone: "+91-9876543211",
    department: "environment",
    status: "available",
    location: {
      lat: 28.5355,
      lng: 77.3910,
      area: "Noida Sector 18"
    },
    workload: {
      current: 1,
      maximum: 4
    },
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "staff003",
    userId: "user_staff_003",
    name: "Amit Singh",
    email: "amit.singh@admin.gov",
    phone: "+91-9876543212",
    department: "safety",
    status: "busy",
    location: {
      lat: 28.6289,
      lng: 77.2065,
      area: "Connaught Place"
    },
    workload: {
      current: 3,
      maximum: 5
    },
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "staff004",
    userId: "user_staff_004",
    name: "Sunita Devi",
    email: "sunita.devi@admin.gov",
    phone: "+91-9876543213",
    department: "infrastructure",
    status: "available",
    location: {
      lat: 28.6448,
      lng: 77.2167,
      area: "Karol Bagh"
    },
    workload: {
      current: 0,
      maximum: 4
    },
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

async function seedData() {
  try {
    console.log('🌱 Starting to seed data...');

    // Add sample issues
    console.log('📝 Adding sample issues...');
    for (const issue of sampleIssues) {
      const docRef = await addDoc(collection(db, 'Issues'), issue);
      console.log(`✅ Added issue: ${docRef.id} - ${issue.description.substring(0, 30)}...`);
    }

    // Add sample staff
    console.log('👥 Adding sample staff...');
    for (const staff of sampleStaff) {
      await setDoc(doc(db, 'Staff', staff.id), staff);
      console.log(`✅ Added staff: ${staff.name} (${staff.department})`);
    }

    console.log('🎉 Sample data seeded successfully!');
    console.log('📊 Dashboard should now show:');
    console.log(`   - ${sampleIssues.length} total issues`);
    console.log(`   - ${sampleIssues.filter(i => i.status === 'pending').length} pending issues`);
    console.log(`   - ${sampleIssues.filter(i => i.resolvedAt && new Date(i.resolvedAt).toDateString() === new Date().toDateString()).length} resolved today`);
    console.log(`   - ${sampleStaff.filter(s => s.status !== 'offline').length} active staff`);
    console.log(`   - ${sampleIssues.filter(i => i.isEmergency).length} emergency issues`);

  } catch (error) {
    console.error('❌ Error seeding data:', error);
  }
}

// Run the seeding
seedData();