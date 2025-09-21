const axios = require('axios');

async function testDashboardAPIs() {
  try {
    console.log('🔍 Testing Dashboard API endpoints...');
    
    const baseURL = 'http://localhost:5000/api';
    
    // First, let's login to get a token
    console.log('1. Logging in...');
    const loginResponse = await axios.post(`${baseURL}/auth/login`, {
      email: 'admin@issuetracker.com',
      password: 'admin123456'
    });
    
    if (loginResponse.data.status !== 'success') {
      console.error('❌ Login failed:', loginResponse.data);
      return;
    }
    
    const token = loginResponse.data.data.token;
    console.log('✅ Login successful, got token');
    
    const headers = {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
    
    // Test issue stats
    console.log('\n2. Testing /api/issues/stats...');
    try {
      const issueStatsResponse = await axios.get(`${baseURL}/issues/stats`, { headers });
      console.log('✅ Issue stats response:', JSON.stringify(issueStatsResponse.data, null, 2));
    } catch (error) {
      console.error('❌ Issue stats failed:', error.response?.status, error.response?.data);
    }
    
    // Test recent issues
    console.log('\n3. Testing /api/issues...');
    try {
      const issuesResponse = await axios.get(`${baseURL}/issues?limit=5&sortBy=createdAt&sortOrder=desc`, { headers });
      console.log('✅ Recent issues response:', JSON.stringify(issuesResponse.data, null, 2));
    } catch (error) {
      console.error('❌ Recent issues failed:', error.response?.status, error.response?.data);
    }
    
    // Test staff
    console.log('\n4. Testing /api/staff...');
    try {
      const staffResponse = await axios.get(`${baseURL}/staff?limit=4`, { headers });
      console.log('✅ Staff response:', JSON.stringify(staffResponse.data, null, 2));
    } catch (error) {
      console.error('❌ Staff failed:', error.response?.status, error.response?.data);
    }
    
    // Test staff stats
    console.log('\n5. Testing /api/staff/stats...');
    try {
      const staffStatsResponse = await axios.get(`${baseURL}/staff/stats`, { headers });
      console.log('✅ Staff stats response:', JSON.stringify(staffStatsResponse.data, null, 2));
    } catch (error) {
      console.error('❌ Staff stats failed:', error.response?.status, error.response?.data);
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testDashboardAPIs();