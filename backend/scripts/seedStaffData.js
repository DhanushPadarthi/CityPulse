const { initializeApp } = require('firebase/app');
const { getFirestore, collection, addDoc, serverTimestamp } = require('firebase/firestore');

// Firebase config (same as in frontend)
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

// Sample staff data
const staffMembers = [
  {
    name: 'Rajesh Kumar',
    email: 'rajesh.kumar@city.gov',
    phone: '+91-9876543210',
    department: 'utilities',
    position: 'Senior Utility Technician',
    status: 'busy',
    workload: { current: 2, maximum: 5 },
    location: { area: 'India Gate Area' },
    skills: ['Electrical', 'Plumbing', 'Emergency Response'],
    experience: 8,
    rating: 4.5,
    assignedIssues: [],
    completedIssues: 45,
    contact: {
      emergency: '+91-9876543211',
      address: '123 Staff Colony, New Delhi'
    },
    performance: {
      tasksCompleted: 45,
      averageResolutionTime: 18,
      customerRating: 4.5,
      efficiency: 92
    }
  },
  {
    name: 'Priya Sharma',
    email: 'priya.sharma@city.gov',
    phone: '+91-9876543220',
    department: 'environment',
    position: 'Environmental Inspector',
    status: 'available',
    workload: { current: 1, maximum: 4 },
    location: { area: 'Noida Sector 18' },
    skills: ['Environmental Analysis', 'Quality Assurance', 'Customer Service'],
    experience: 5,
    rating: 4.7,
    assignedIssues: [],
    completedIssues: 32,
    contact: {
      emergency: '+91-9876543221',
      address: '456 Green View Apartments, Noida'
    },
    performance: {
      tasksCompleted: 32,
      averageResolutionTime: 22,
      customerRating: 4.7,
      efficiency: 88
    }
  },
  {
    name: 'Amit Singh',
    email: 'amit.singh@city.gov',
    phone: '+91-9876543230',
    department: 'safety',
    position: 'Safety Officer',
    status: 'busy',
    workload: { current: 3, maximum: 5 },
    location: { area: 'Connaught Place' },
    skills: ['Safety Inspector', 'Emergency Response', 'Project Management'],
    experience: 12,
    rating: 4.8,
    assignedIssues: [],
    completedIssues: 78,
    contact: {
      emergency: '+91-9876543231',
      address: '789 Safety Plaza, CP, New Delhi'
    },
    performance: {
      tasksCompleted: 78,
      averageResolutionTime: 16,
      customerRating: 4.8,
      efficiency: 95
    }
  },
  {
    name: 'Sunita Devi',
    email: 'sunita.devi@city.gov',
    phone: '+91-9876543240',
    department: 'infrastructure',
    position: 'Infrastructure Specialist',
    status: 'available',
    workload: { current: 0, maximum: 4 },
    location: { area: 'Karol Bagh' },
    skills: ['Construction', 'IT Support', 'Quality Assurance'],
    experience: 6,
    rating: 4.3,
    assignedIssues: [],
    completedIssues: 38,
    contact: {
      emergency: '+91-9876543241',
      address: '321 Infrastructure Hub, Karol Bagh'
    },
    performance: {
      tasksCompleted: 38,
      averageResolutionTime: 24,
      customerRating: 4.3,
      efficiency: 85
    }
  },
  {
    name: 'Vikram Mehta',
    email: 'vikram.mehta@city.gov',
    phone: '+91-9876543250',
    department: 'transportation',
    position: 'Traffic Management Coordinator',
    status: 'active',
    workload: { current: 2, maximum: 6 },
    location: { area: 'Dwarka Sector 21' },
    skills: ['Traffic Management', 'Public Relations', 'Customer Service'],
    experience: 10,
    rating: 4.6,
    assignedIssues: [],
    completedIssues: 56,
    contact: {
      emergency: '+91-9876543251',
      address: '654 Transport Nagar, Dwarka'
    },
    performance: {
      tasksCompleted: 56,
      averageResolutionTime: 20,
      customerRating: 4.6,
      efficiency: 90
    }
  },
  {
    name: 'Anita Gupta',
    email: 'anita.gupta@city.gov',
    phone: '+91-9876543260',
    department: 'maintenance',
    position: 'Maintenance Supervisor',
    status: 'on_leave',
    workload: { current: 0, maximum: 5 },
    location: { area: 'Lajpat Nagar' },
    skills: ['Electrical', 'Plumbing', 'Project Management'],
    experience: 15,
    rating: 4.9,
    assignedIssues: [],
    completedIssues: 92,
    contact: {
      emergency: '+91-9876543261',
      address: '987 Maintenance Block, Lajpat Nagar'
    },
    performance: {
      tasksCompleted: 92,
      averageResolutionTime: 14,
      customerRating: 4.9,
      efficiency: 97
    }
  },
  {
    name: 'Rohit Sharma',
    email: 'rohit.sharma@city.gov',
    phone: '+91-9876543270',
    department: 'utilities',
    position: 'Junior Technician',
    status: 'available',
    workload: { current: 1, maximum: 3 },
    location: { area: 'Rohini Sector 15' },
    skills: ['Electrical', 'Customer Service'],
    experience: 2,
    rating: 3.8,
    assignedIssues: [],
    completedIssues: 12,
    contact: {
      emergency: '+91-9876543271',
      address: '159 New Tech Colony, Rohini'
    },
    performance: {
      tasksCompleted: 12,
      averageResolutionTime: 30,
      customerRating: 3.8,
      efficiency: 75
    }
  },
  {
    name: 'Deepika Yadav',
    email: 'deepika.yadav@city.gov',
    phone: '+91-9876543280',
    department: 'environment',
    position: 'Senior Environmental Analyst',
    status: 'busy',
    workload: { current: 4, maximum: 5 },
    location: { area: 'Gurgaon Cyber Hub' },
    skills: ['Environmental Analysis', 'Quality Assurance', 'Public Relations'],
    experience: 9,
    rating: 4.4,
    assignedIssues: [],
    completedIssues: 67,
    contact: {
      emergency: '+91-9876543281',
      address: '753 Eco Gardens, Gurgaon'
    },
    performance: {
      tasksCompleted: 67,
      averageResolutionTime: 19,
      customerRating: 4.4,
      efficiency: 89
    }
  }
];

async function seedStaffData() {
  console.log('🌱 Starting to seed staff data...');
  
  try {
    for (const staff of staffMembers) {
      const staffWithTimestamps = {
        ...staff,
        joinDate: serverTimestamp(),
        lastActive: serverTimestamp()
      };
      
      const docRef = await addDoc(collection(db, 'Staff'), staffWithTimestamps);
      console.log(`✅ Added staff member: ${staff.name} (ID: ${docRef.id})`);
    }
    
    console.log('🎉 Successfully seeded all staff data!');
    console.log(`📊 Total staff members added: ${staffMembers.length}`);
    
    // Print summary
    console.log('\n📋 Department Summary:');
    const deptCounts = staffMembers.reduce((acc, staff) => {
      acc[staff.department] = (acc[staff.department] || 0) + 1;
      return acc;
    }, {});
    
    Object.entries(deptCounts).forEach(([dept, count]) => {
      console.log(`   ${dept}: ${count} members`);
    });
    
  } catch (error) {
    console.error('❌ Error seeding staff data:', error);
  }
  
  process.exit(0);
}

seedStaffData();