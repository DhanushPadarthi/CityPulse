const { initializeApp } = require('firebase/app');
const { getFirestore, collection, getDocs, doc, updateDoc, addDoc } = require('firebase/firestore');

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

// Sample locations around Delhi for testing
const sampleLocations = [
  { lat: 28.6139, lng: 77.2090, address: "Connaught Place, New Delhi" },
  { lat: 28.6562, lng: 77.2410, address: "Red Fort, Delhi" },
  { lat: 28.6129, lng: 77.2295, address: "India Gate, New Delhi" },
  { lat: 28.5706, lng: 77.3272, address: "Akshardham Temple, Delhi" },
  { lat: 28.6469, lng: 77.2167, address: "Karol Bagh, Delhi" },
  { lat: 28.5355, lng: 77.3910, address: "Noida Sector 62" },
  { lat: 28.4595, lng: 77.0266, address: "Gurgaon Cyber City" },
  { lat: 28.6692, lng: 77.4538, address: "Ghaziabad" },
  { lat: 28.7041, lng: 77.1025, address: "Rohini, Delhi" },
  { lat: 28.5494, lng: 77.2699, address: "Lajpat Nagar, Delhi" },
  { lat: 28.6304, lng: 77.2177, address: "Rajouri Garden, Delhi" },
  { lat: 28.5676, lng: 77.2021, address: "Saket, Delhi" },
  { lat: 28.6877, lng: 77.2273, address: "Civil Lines, Delhi" },
  { lat: 28.5521, lng: 77.2663, address: "Greater Kailash, Delhi" },
  { lat: 28.6219, lng: 77.2068, address: "Vasant Kunj, Delhi" }
];

const sampleIssues = [
  {
    description: "Water leakage in main road causing traffic disruption",
    severity: "high",
    category: "infrastructure", 
    status: "pending",
    reportedBy: "citizen@example.com",
    priority: 4
  },
  {
    description: "Street light not working in residential area", 
    severity: "medium",
    category: "utilities",
    status: "in_progress",
    assignedTo: "staff@test.com",
    priority: 2
  },
  {
    description: "Pothole on highway needs immediate repair",
    severity: "critical",
    category: "roads",
    status: "pending", 
    reportedBy: "driver@example.com",
    priority: 5
  },
  {
    description: "Garbage not collected for 3 days",
    severity: "medium", 
    category: "sanitation",
    status: "pending",
    reportedBy: "resident@example.com",
    priority: 3
  },
  {
    description: "Tree fallen blocking pedestrian walkway",
    severity: "high",
    category: "environment", 
    status: "resolved",
    assignedTo: "staff@test.com",
    priority: 4
  },
  {
    description: "Traffic signal malfunction at busy intersection",
    severity: "critical",
    category: "traffic",
    status: "in_progress",
    assignedTo: "admin@test.com", 
    priority: 5
  },
  {
    description: "Water supply disrupted in apartment complex",
    severity: "high",
    category: "utilities",
    status: "pending",
    reportedBy: "society@example.com",
    priority: 4
  },
  {
    description: "Illegal parking causing road blockage",
    severity: "low", 
    category: "traffic",
    status: "resolved",
    priority: 1
  },
  {
    description: "Construction debris dumped on public road",
    severity: "medium",
    category: "sanitation",
    status: "pending",
    reportedBy: "citizen@example.com", 
    priority: 2
  },
  {
    description: "Manhole cover missing - safety hazard",
    severity: "critical",
    category: "infrastructure",
    status: "in_progress",
    assignedTo: "staff@test.com",
    priority: 5
  }
];

async function createSampleIssuesWithLocations() {
  console.log('🗺️  Creating sample issues with geographic locations...\n');
  
  try {
    // Create issues with random locations
    for (let i = 0; i < sampleIssues.length; i++) {
      const issue = sampleIssues[i];
      const location = sampleLocations[i % sampleLocations.length];
      
      const issueData = {
        ...issue,
        location: {
          address: location.address,
          coordinates: {
            lat: location.lat + (Math.random() - 0.5) * 0.01, // Add small random offset
            lng: location.lng + (Math.random() - 0.5) * 0.01
          }
        },
        createdAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000), // Random date in last week
        updatedAt: new Date()
      };
      
      const docRef = await addDoc(collection(db, 'Issues'), issueData);
      console.log(`✅ Created issue: ${issueData.description.substring(0, 40)}...`);
      console.log(`   Location: ${location.address}`);
      console.log(`   Coordinates: ${location.lat}, ${location.lng}`);
      console.log(`   Severity: ${issueData.severity} | Status: ${issueData.status}`);
      console.log(`   ID: ${docRef.id}\n`);
    }
    
    console.log(`🎉 Successfully created ${sampleIssues.length} sample issues with locations!`);
    console.log('📍 Issues are distributed around Delhi area for testing the map view');
    
  } catch (error) {
    console.error('❌ Error creating sample issues:', error);
  }
  
  process.exit(0);
}

createSampleIssuesWithLocations();