const { 
  collection, 
  doc, 
  addDoc, 
  getDoc, 
  getDocs, 
  setDoc,
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  limit, 
  startAfter,
  onSnapshot
} = require('firebase/firestore');
const { db } = require('../config/firebase');

/**
 * Generic Firestore service for CRUD operations
 */
class FirestoreService {
  constructor(collectionName) {
    this.collectionName = collectionName;
    this.collectionRef = collection(db, collectionName);
  }

  /**
   * Create a new document
   */
  async create(data, customId = null) {
    try {
      if (customId) {
        const docRef = doc(this.collectionRef, customId);
        await setDoc(docRef, data);
        return { id: customId, ...data };
      } else {
        const docRef = await addDoc(this.collectionRef, data);
        return { id: docRef.id, ...data };
      }
    } catch (error) {
      console.error(`Error creating document in ${this.collectionName}:`, error);
      throw error;
    }
  }

  /**
   * Get a document by ID
   */
  async getById(id) {
    try {
      const docRef = doc(this.collectionRef, id);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() };
      } else {
        return null;
      }
    } catch (error) {
      console.error(`Error getting document ${id} from ${this.collectionName}:`, error);
      throw error;
    }
  }

  /**
   * Get all documents with optional filtering
   */
  async getAll(filters = [], orderByField = null, limitCount = null) {
    try {
      let q = this.collectionRef;

      // Apply filters
      if (filters.length > 0) {
        filters.forEach(filter => {
          q = query(q, where(filter.field, filter.operator, filter.value));
        });
      }

      // Apply ordering
      if (orderByField) {
        q = query(q, orderBy(orderByField.field, orderByField.direction || 'asc'));
      }

      // Apply limit
      if (limitCount) {
        q = query(q, limit(limitCount));
      }

      const querySnapshot = await getDocs(q);
      const documents = [];
      
      querySnapshot.forEach((doc) => {
        documents.push({ id: doc.id, ...doc.data() });
      });

      return documents;
    } catch (error) {
      console.error(`Error getting documents from ${this.collectionName}:`, error);
      throw error;
    }
  }

  /**
   * Update a document
   */
  async update(id, updates) {
    try {
      const docRef = doc(this.collectionRef, id);
      await updateDoc(docRef, updates);
      return { id, ...updates };
    } catch (error) {
      console.error(`Error updating document ${id} in ${this.collectionName}:`, error);
      throw error;
    }
  }

  /**
   * Delete a document
   */
  async delete(id) {
    try {
      const docRef = doc(this.collectionRef, id);
      await deleteDoc(docRef);
      return { id, deleted: true };
    } catch (error) {
      console.error(`Error deleting document ${id} from ${this.collectionName}:`, error);
      throw error;
    }
  }

  /**
   * Search documents with multiple conditions
   */
  async search(searchParams) {
    try {
      let q = this.collectionRef;

      // Build query from search parameters
      if (searchParams.filters) {
        searchParams.filters.forEach(filter => {
          q = query(q, where(filter.field, filter.operator, filter.value));
        });
      }

      if (searchParams.orderBy) {
        q = query(q, orderBy(searchParams.orderBy.field, searchParams.orderBy.direction));
      }

      if (searchParams.limit) {
        q = query(q, limit(searchParams.limit));
      }

      if (searchParams.startAfter) {
        q = query(q, startAfter(searchParams.startAfter));
      }

      const querySnapshot = await getDocs(q);
      const documents = [];
      
      querySnapshot.forEach((doc) => {
        documents.push({ id: doc.id, ...doc.data() });
      });

      return {
        documents,
        count: documents.length,
        hasMore: documents.length === searchParams.limit
      };
    } catch (error) {
      console.error(`Error searching documents in ${this.collectionName}:`, error);
      throw error;
    }
  }

  /**
   * Get paginated results
   */
  async getPaginated(page = 1, pageSize = 10, orderByField = 'createdAt', orderDirection = 'desc') {
    try {
      let q = query(
        this.collectionRef,
        orderBy(orderByField, orderDirection),
        limit(pageSize)
      );

      // If not the first page, start after the last document of previous page
      if (page > 1) {
        const skipCount = (page - 1) * pageSize;
        const previousQuery = query(
          this.collectionRef,
          orderBy(orderByField, orderDirection),
          limit(skipCount)
        );
        const previousSnapshot = await getDocs(previousQuery);
        const lastDoc = previousSnapshot.docs[previousSnapshot.docs.length - 1];
        
        if (lastDoc) {
          q = query(q, startAfter(lastDoc));
        }
      }

      const querySnapshot = await getDocs(q);
      const documents = [];
      
      querySnapshot.forEach((doc) => {
        documents.push({ id: doc.id, ...doc.data() });
      });

      // Get total count (this is expensive, consider caching)
      const totalSnapshot = await getDocs(this.collectionRef);
      const totalCount = totalSnapshot.size;

      return {
        documents,
        pagination: {
          page,
          pageSize,
          totalCount,
          totalPages: Math.ceil(totalCount / pageSize),
          hasNext: (page * pageSize) < totalCount,
          hasPrev: page > 1
        }
      };
    } catch (error) {
      console.error(`Error getting paginated documents from ${this.collectionName}:`, error);
      throw error;
    }
  }

  /**
   * Set up real-time listener
   */
  onSnapshot(callback, filters = []) {
    try {
      let q = this.collectionRef;

      if (filters.length > 0) {
        filters.forEach(filter => {
          q = query(q, where(filter.field, filter.operator, filter.value));
        });
      }

      return onSnapshot(q, (querySnapshot) => {
        const documents = [];
        querySnapshot.forEach((doc) => {
          documents.push({ id: doc.id, ...doc.data() });
        });
        callback(documents);
      });
    } catch (error) {
      console.error(`Error setting up listener for ${this.collectionName}:`, error);
      throw error;
    }
  }

  /**
   * Batch operations (for future use)
   */
  async batchOperation(operations) {
    // TODO: Implement batch operations using writeBatch
    // This will be useful for operations that need to be atomic
  }
}

// Create service instances for each collection
const usersService = new FirestoreService('Users');
const issuesService = new FirestoreService('Issues');
const staffService = new FirestoreService('Staff');
const emergencyService = new FirestoreService('Emergency');

module.exports = {
  FirestoreService,
  usersService,
  issuesService,
  staffService,
  emergencyService
};