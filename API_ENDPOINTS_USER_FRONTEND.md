# API Endpoints for User Frontend (Flutter) - Smart Issue Management System

## Base URL
```
Production: https://api.issuemanagement.com
Development: http://localhost:3000
```

## Authentication Headers
```javascript
{
  "Content-Type": "application/json",
  "Authorization": "Bearer <JWT_TOKEN>",
  "X-API-Version": "v1"
}
```

---

## 🔐 Authentication Endpoints

### 1. User Registration
```http
POST /api/auth/register
```
**Request Body:**
```json
{
  "name": "John Doe",
  "phoneNumber": "+1234567890",
  "email": "john.doe@example.com",
  "primaryLocation": {
    "address": "123 Main St, City, State",
    "coordinates": {
      "latitude": 40.7128,
      "longitude": -74.0060
    }
  },
  "username": "johndoe",
  "password": "SecurePassword123!"
}
```
**Response:**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "userId": "firebase_user_id",
    "email": "john.doe@example.com",
    "token": "jwt_token_here"
  }
}
```

### 2. User Login
```http
POST /api/auth/login
```
**Request Body:**
```json
{
  "identifier": "johndoe", // username, phone, or email
  "password": "SecurePassword123!"
}
```
**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "userId": "firebase_user_id",
    "email": "john.doe@example.com",
    "name": "John Doe",
    "token": "jwt_token_here",
    "refreshToken": "refresh_token_here",
    "expiresIn": 3600
  }
}
```

### 3. Token Refresh
```http
POST /api/auth/refresh
```
**Request Body:**
```json
{
  "refreshToken": "refresh_token_here"
}
```

### 4. Logout
```http
POST /api/auth/logout
```
**Headers:** Authorization required

---

## 🏠 Dashboard/Landing Page Endpoints

### 5. Get Alerts
```http
GET /api/dashboard/alerts
```
**Query Parameters:**
```
?location=lat,lng&radius=5&limit=10&offset=0
```
**Response:**
```json
{
  "success": true,
  "data": {
    "alerts": [
      {
        "id": "alert_id",
        "title": "Water Supply Disruption",
        "message": "Water supply will be disrupted in Area X",
        "severity": "high",
        "category": "utilities",
        "location": "Area X, City",
        "createdAt": "2025-09-20T10:30:00Z",
        "isActive": true
      }
    ],
    "totalCount": 25
  }
}
```

### 6. Get Local News
```http
GET /api/dashboard/news
```
**Query Parameters:**
```
?location=lat,lng&category=municipal&limit=10&offset=0
```
**Response:**
```json
{
  "success": true,
  "data": {
    "news": [
      {
        "id": "news_id",
        "title": "New Park Construction Begins",
        "summary": "Construction of new community park starts next week",
        "imageUrl": "https://storage.googleapis.com/news_image.jpg",
        "publishedAt": "2025-09-20T08:00:00Z",
        "category": "infrastructure",
        "sourceUrl": "https://city.gov/news/park-construction"
      }
    ],
    "totalCount": 15
  }
}
```

### 7. Get Events
```http
GET /api/dashboard/events
```
**Query Parameters:**
```
?location=lat,lng&startDate=2025-09-20&endDate=2025-10-20&category=community
```
**Response:**
```json
{
  "success": true,
  "data": {
    "events": [
      {
        "id": "event_id",
        "title": "Community Clean-up Drive",
        "description": "Join us for a community clean-up event",
        "startDate": "2025-09-25T09:00:00Z",
        "endDate": "2025-09-25T17:00:00Z",
        "location": {
          "address": "Central Park, City",
          "coordinates": {
            "latitude": 40.7829,
            "longitude": -73.9654
          }
        },
        "organizer": "City Council",
        "category": "environment",
        "registrationRequired": true,
        "maxParticipants": 100,
        "currentParticipants": 45
      }
    ],
    "totalCount": 8
  }
}
```

---

## 📋 Issue Management Endpoints

### 8. Get Issues Feed
```http
GET /api/issues
```
**Query Parameters:**
```
?location=lat,lng
&radius=10
&category=infrastructure,utilities
&date=2025-09-20
&sort=relevance
&status=pending,in_progress
&limit=20
&offset=0
&userId=current_user_id
```
**Response:**
```json
{
  "success": true,
  "data": {
    "issues": [
      {
        "id": "issue_id",
        "description": "Pothole on Main Street causing traffic issues",
        "category": ["infrastructure", "transportation"],
        "severity": "medium",
        "status": "pending",
        "priority": 3,
        "location": {
          "address": "Main Street, Block 5",
          "coordinates": {
            "latitude": 40.7580,
            "longitude": -73.9855
          }
        },
        "images": [
          "https://storage.googleapis.com/image1.jpg",
          "https://storage.googleapis.com/image2.jpg"
        ],
        "videos": ["https://storage.googleapis.com/video1.mp4"],
        "audioFiles": ["https://storage.googleapis.com/audio1.mp3"],
        "reportedBy": {
          "userId": "user_id",
          "name": "Jane Smith"
        },
        "assignedTo": "staff_id",
        "upvotes": 15,
        "hasUserUpvoted": false,
        "createdAt": "2025-09-20T10:30:00Z",
        "updatedAt": "2025-09-20T12:15:00Z",
        "shareUrl": "https://app.issuemanagement.com/issues/issue_id"
      }
    ],
    "totalCount": 150,
    "userIssuesCount": 5,
    "emergencyIssuesUsed": 2
  }
}
```

### 9. Get Single Issue Details
```http
GET /api/issues/:issueId
```
**Response:**
```json
{
  "success": true,
  "data": {
    "issue": {
      // Same structure as above with additional fields
      "updates": [
        {
          "id": "update_id",
          "message": "Issue has been assigned to maintenance team",
          "status": "in_progress",
          "updatedBy": "admin_id",
          "createdAt": "2025-09-20T14:30:00Z"
        }
      ],
      "supportingUsers": [
        {
          "userId": "user_id",
          "name": "John Doe",
          "contribution": {
            "type": "image",
            "mediaUrl": "https://storage.googleapis.com/support_image.jpg",
            "description": "Additional angle of the pothole"
          },
          "createdAt": "2025-09-20T11:00:00Z"
        }
      ]
    }
  }
}
```

### 10. Create New Issue
```http
POST /api/issues
```
**Request Body:**
```json
{
  "description": "Large pothole causing vehicle damage on Main Street",
  "category": ["infrastructure", "transportation"],
  "priority": "high", // low, medium, high, emergency
  "location": {
    "address": "Main Street, Block 5, City",
    "coordinates": {
      "latitude": 40.7580,
      "longitude": -73.9855
    },
    "landmark": "Near City Bank"
  },
  "mediaFiles": [
    {
      "type": "image",
      "url": "https://storage.googleapis.com/uploaded_image.jpg",
      "caption": "Pothole causing traffic issues"
    }
  ],
  "isAnonymous": false
}
```
**Response:**
```json
{
  "success": true,
  "message": "Issue created successfully",
  "data": {
    "issueId": "new_issue_id",
    "status": "pending",
    "shareUrl": "https://app.issuemanagement.com/issues/new_issue_id",
    "emergencyIssuesRemaining": 3
  }
}
```

### 11. Upvote/Support Existing Issue
```http
POST /api/issues/:issueId/upvote
```
**Request Body:**
```json
{
  "contribution": {
    "type": "image", // image, video, audio, text
    "mediaUrl": "https://storage.googleapis.com/support_media.jpg",
    "description": "Additional evidence supporting this issue"
  }
}
```
**Response:**
```json
{
  "success": true,
  "message": "Support added successfully",
  "data": {
    "newUpvoteCount": 16,
    "contributionId": "contribution_id"
  }
}
```

### 12. Remove Upvote
```http
DELETE /api/issues/:issueId/upvote
```

### 13. Review Resolved Issue
```http
POST /api/issues/:issueId/review
```
**Request Body:**
```json
{
  "satisfactionRating": "unsatisfactory", // satisfactory, unsatisfactory
  "feedback": "Issue not completely resolved, still has problems",
  "evidenceMedia": [
    {
      "type": "image",
      "url": "https://storage.googleapis.com/evidence_image.jpg"
    }
  ]
}
```
**Response:**
```json
{
  "success": true,
  "message": "Review submitted successfully",
  "data": {
    "reviewId": "review_id",
    "newStatus": "review_pending"
  }
}
```

---

## 📁 File Upload Endpoints

### 14. Upload Image
```http
POST /api/upload/image
```
**Request:** Multipart form data
```
file: [image_file]
folder: "issues" // issues, profiles, support
quality: "medium" // low, medium, high
```
**Response:**
```json
{
  "success": true,
  "data": {
    "url": "https://storage.googleapis.com/bucket/images/unique_filename.jpg",
    "fileName": "unique_filename.jpg",
    "size": 1024000,
    "mimeType": "image/jpeg"
  }
}
```

### 15. Upload Video
```http
POST /api/upload/video
```
**Request:** Multipart form data
```
file: [video_file]
folder: "issues"
maxDuration: 60 // seconds
```

### 16. Upload Audio
```http
POST /api/upload/audio
```
**Request:** Multipart form data
```
file: [audio_file]
folder: "issues"
maxDuration: 120 // seconds
```

---

## 🏢 Department Information Endpoints

### 17. Get All Departments
```http
GET /api/departments
```
**Response:**
```json
{
  "success": true,
  "data": {
    "departments": [
      {
        "id": "dept_id",
        "name": "Public Works Department",
        "description": "Handles infrastructure and maintenance issues",
        "categories": ["infrastructure", "utilities", "transportation"],
        "contactEmail": "publicworks@city.gov",
        "emergencyContact": "+1-800-EMERGENCY",
        "officeHours": "Monday-Friday, 8:00 AM - 6:00 PM",
        "location": {
          "address": "123 Government Center, City",
          "coordinates": {
            "latitude": 40.7589,
            "longitude": -73.9851
          }
        },
        "website": "https://city.gov/public-works",
        "averageResponseTime": "24 hours"
      }
    ]
  }
}
```

### 18. Get Department Details
```http
GET /api/departments/:departmentId
```

---

## 👤 User Profile & Account Endpoints

### 19. Get User Profile
```http
GET /api/users/:userId
```
**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user_id",
      "name": "John Doe",
      "email": "john.doe@example.com",
      "phoneNumber": "+1234567890",
      "username": "johndoe",
      "primaryLocation": {
        "address": "123 Main St, City, State",
        "coordinates": {
          "latitude": 40.7128,
          "longitude": -74.0060
        }
      },
      "profileImage": "https://storage.googleapis.com/profile_image.jpg",
      "joinedDate": "2025-01-15T10:30:00Z",
      "issuesRaised": 12,
      "issuesUpvoted": 45,
      "reputationScore": 89,
      "emergencyIssuesUsed": 2,
      "emergencyIssuesLimit": 5,
      "isVerified": true
    }
  }
}
```

### 20. Update User Profile
```http
PUT /api/users/:userId
```
**Request Body:**
```json
{
  "name": "John Doe Updated",
  "primaryLocation": {
    "address": "456 New Street, City, State",
    "coordinates": {
      "latitude": 40.7150,
      "longitude": -74.0080
    }
  },
  "profileImage": "https://storage.googleapis.com/new_profile_image.jpg"
}
```

### 21. Get User's Issues History
```http
GET /api/issues?userId=:userId
```
**Query Parameters:**
```
?status=all&sort=newest&limit=20&offset=0
```
**Response:**
```json
{
  "success": true,
  "data": {
    "issues": [
      // Array of user's issues with same structure as issue feed
    ],
    "summary": {
      "totalIssues": 12,
      "pendingIssues": 3,
      "inProgressIssues": 2,
      "resolvedIssues": 7,
      "emergencyIssuesUsed": 2
    }
  }
}
```

### 22. Get User's Upvoted Issues
```http
GET /api/users/:userId/upvoted-issues
```

---

## 🎯 Notifications Endpoints

### 23. Get User Notifications
```http
GET /api/notifications
```
**Query Parameters:**
```
?type=all&read=false&limit=50&offset=0
```
**Response:**
```json
{
  "success": true,
  "data": {
    "notifications": [
      {
        "id": "notification_id",
        "type": "issue_status_update",
        "title": "Your issue has been assigned",
        "message": "Your reported pothole issue has been assigned to maintenance team",
        "isRead": false,
        "createdAt": "2025-09-20T15:30:00Z",
        "relatedIssueId": "issue_id",
        "actionUrl": "/issues/issue_id"
      }
    ],
    "unreadCount": 5
  }
}
```

### 24. Mark Notification as Read
```http
PUT /api/notifications/:notificationId/read
```

### 25. Update FCM Token
```http
POST /api/users/fcm-token
```
**Request Body:**
```json
{
  "fcmToken": "firebase_messaging_token",
  "platform": "android" // android, ios
}
```

---

## 🆘 Support & Help Endpoints

### 26. Submit Support Ticket
```http
POST /api/support
```
**Request Body:**
```json
{
  "subject": "Unable to upload images",
  "message": "I'm having trouble uploading images to my issue report",
  "category": "technical", // technical, account, general
  "priority": "medium",
  "attachments": [
    "https://storage.googleapis.com/screenshot.jpg"
  ]
}
```
**Response:**
```json
{
  "success": true,
  "message": "Support ticket created successfully",
  "data": {
    "ticketId": "TICKET-12345",
    "estimatedResponseTime": "24 hours"
  }
}
```

### 27. Get FAQ
```http
GET /api/support/faq
```

### 28. Get Help Articles
```http
GET /api/support/articles
```

---

## 📊 Analytics & Feedback Endpoints

### 29. Submit App Feedback
```http
POST /api/feedback
```
**Request Body:**
```json
{
  "rating": 5,
  "category": "user_experience", // user_experience, performance, features
  "feedback": "Great app, very easy to use!",
  "appVersion": "1.0.0",
  "deviceInfo": {
    "platform": "android",
    "version": "11",
    "model": "Samsung Galaxy S21"
  }
}
```

### 30. Report Content/Issue
```http
POST /api/reports
```
**Request Body:**
```json
{
  "type": "inappropriate_content",
  "resourceType": "issue", // issue, comment, user
  "resourceId": "issue_id",
  "reason": "spam",
  "description": "This appears to be spam content"
}
```

---

## 🔍 Search & Discovery Endpoints

### 31. Search Issues
```http
GET /api/search/issues
```
**Query Parameters:**
```
?q=pothole+main+street
&location=lat,lng
&radius=5
&category=infrastructure
&sort=relevance
&limit=20
&offset=0
```

### 32. Get Popular Issues
```http
GET /api/issues/popular
```
**Query Parameters:**
```
?timeframe=week&location=lat,lng&limit=10
```

### 33. Get Trending Categories
```http
GET /api/categories/trending
```

---

## 🌍 Location Services Endpoints

### 34. Reverse Geocoding
```http
GET /api/location/reverse-geocode
```
**Query Parameters:**
```
?lat=40.7580&lng=-73.9855
```
**Response:**
```json
{
  "success": true,
  "data": {
    "address": "123 Main Street, New York, NY 10001",
    "locality": "Manhattan",
    "administrativeArea": "New York",
    "country": "United States",
    "postalCode": "10001"
  }
}
```

### 35. Address Autocomplete
```http
GET /api/location/autocomplete
```
**Query Parameters:**
```
?input=123+main+st&location=lat,lng
```

---

## 📱 App Configuration Endpoints

### 36. Get App Configuration
```http
GET /api/app/config
```
**Response:**
```json
{
  "success": true,
  "data": {
    "version": {
      "minimum": "1.0.0",
      "latest": "1.2.0",
      "forceUpdate": false
    },
    "features": {
      "videoUpload": true,
      "audioUpload": true,
      "anonymousReporting": true,
      "realTimeChat": false
    },
    "limits": {
      "maxImageSize": 10485760,
      "maxVideoSize": 52428800,
      "maxAudioDuration": 120,
      "emergencyIssuesPerUser": 5,
      "issuesPerDay": 10
    },
    "categories": [
      {
        "id": "infrastructure",
        "name": "Infrastructure",
        "icon": "construction",
        "color": "#FF6B35",
        "subcategories": ["roads", "bridges", "buildings"]
      }
    ]
  }
}
```

---

## 🔄 Real-time WebSocket Events

### Connection
```javascript
// WebSocket connection for real-time updates
ws://localhost:3000/ws?token=jwt_token
```

### Events to Listen:
```javascript
// Issue status updates
{
  "event": "issue_status_updated",
  "data": {
    "issueId": "issue_id",
    "newStatus": "in_progress",
    "message": "Issue has been assigned to maintenance team"
  }
}

// New issues in user's area
{
  "event": "new_issue_nearby",
  "data": {
    "issue": { /* issue object */ },
    "distance": 0.5 // km
  }
}

// Emergency alerts
{
  "event": "emergency_alert",
  "data": {
    "alertId": "alert_id",
    "title": "Flash Flood Warning",
    "message": "Avoid low-lying areas",
    "severity": "critical",
    "location": "Downtown Area"
  }
}
```

---

## 🚨 Error Responses

### Standard Error Format
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input provided",
    "details": {
      "field": "email",
      "issue": "Email format is invalid"
    }
  },
  "timestamp": "2025-09-20T15:30:00Z"
}
```

### Common Error Codes
- `UNAUTHORIZED` (401)
- `FORBIDDEN` (403)
- `NOT_FOUND` (404)
- `VALIDATION_ERROR` (400)
- `RATE_LIMITED` (429)
- `INTERNAL_ERROR` (500)
- `MAINTENANCE_MODE` (503)

---

## 📋 Rate Limiting

```
General APIs: 100 requests/minute/user
Upload APIs: 10 requests/minute/user
Authentication: 5 requests/minute/IP
Emergency Issues: 5 per day/user
```

This comprehensive API specification provides all endpoints needed for your Flutter user frontend application to integrate seamlessly with the Smart Issue Management System backend.