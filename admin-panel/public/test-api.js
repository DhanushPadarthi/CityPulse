// Test authentication and API endpoints
console.log('Testing dashboard API endpoints...');

// Check if user is logged in
const authToken = localStorage.getItem('authToken');
const user = localStorage.getItem('user');

console.log('Auth Token:', authToken ? 'Present' : 'Missing');
console.log('User Data:', user ? JSON.parse(user) : 'Missing');

if (!authToken) {
  console.error('❌ No authentication token found. Please log in first.');
} else {
  console.log('✅ Authentication token found');
  
  // Test API calls
  const testAPI = async () => {
    const baseURL = 'http://localhost:5000/api';
    
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${authToken}`
    };
    
    try {
      // Test issue stats
      console.log('Testing /api/issues/stats...');
      const issueStatsResponse = await fetch(`${baseURL}/issues/stats`, { headers });
      console.log('Issue stats status:', issueStatsResponse.status);
      if (issueStatsResponse.ok) {
        const issueStatsData = await issueStatsResponse.json();
        console.log('Issue stats data:', issueStatsData);
      } else {
        console.error('Issue stats error:', await issueStatsResponse.text());
      }
      
      // Test recent issues
      console.log('Testing /api/issues...');
      const issuesResponse = await fetch(`${baseURL}/issues?limit=5&sortBy=createdAt&sortOrder=desc`, { headers });
      console.log('Issues status:', issuesResponse.status);
      if (issuesResponse.ok) {
        const issuesData = await issuesResponse.json();
        console.log('Issues data:', issuesData);
      } else {
        console.error('Issues error:', await issuesResponse.text());
      }
      
      // Test staff stats
      console.log('Testing /api/staff/stats...');
      const staffStatsResponse = await fetch(`${baseURL}/staff/stats`, { headers });
      console.log('Staff stats status:', staffStatsResponse.status);
      if (staffStatsResponse.ok) {
        const staffStatsData = await staffStatsResponse.json();
        console.log('Staff stats data:', staffStatsData);
      } else {
        console.error('Staff stats error:', await staffStatsResponse.text());
      }
      
    } catch (error) {
      console.error('API Test Error:', error);
    }
  };
  
  testAPI();
}