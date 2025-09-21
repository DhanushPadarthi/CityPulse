const axios = require('axios');

async function createAdminViaAPI() {
  try {
    console.log('🔧 Creating admin user via API...');
    
    const response = await axios.post('http://localhost:5000/api/auth/register', {
      email: 'admin@issuetracker.com',
      password: 'admin123456',
      name: 'System Administrator',
      role: 'admin'
    });
    
    if (response.data.status === 'success') {
      console.log('✅ Admin user created successfully!');
      console.log('🎯 Admin login credentials:');
      console.log('   Email: admin@issuetracker.com');
      console.log('   Password: admin123456');
      console.log('🚀 You can now log in to the admin panel!');
    } else {
      console.log('Response:', response.data);
    }
    
  } catch (error) {
    console.error('❌ Error creating admin user:', error.response?.data || error.message);
    
    if (error.response?.status === 400 && error.response?.data?.message?.includes('already exists')) {
      console.log('ℹ️  Admin user already exists. Use these credentials:');
      console.log('   Email: admin@issuetracker.com');
      console.log('   Password: admin123456');
    }
  }
}

createAdminViaAPI();