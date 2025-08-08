# Firebase Setup Guide

## Required Firestore Indexes

To ensure optimal performance and avoid query errors, you need to create the following composite indexes in your Firebase Firestore:

### 1. Subscriptions Collection Index

**Collection**: `subscriptions`
**Fields to index**:
- `userId` (Ascending)
- `createdAt` (Descending)

**Steps to create**:
1. Go to [Firebase Console](https://console.firebase.google.com)
2. Select your project: `milk-product-10ebe`
3. Navigate to **Firestore Database** → **Indexes** tab
4. Click **Create Index**
5. Set:
   - **Collection ID**: `subscriptions`
   - **Fields**:
     - `userId` (Ascending)
     - `createdAt` (Descending)
6. Click **Create**

### 2. Orders Collection Index (if needed)

**Collection**: `orders`
**Fields to index**:
- `userId` (Ascending)
- `orderTime` (Descending)

### 3. Alternative Solution

If you prefer not to create indexes immediately, the app will work with the fallback method that:
- Fetches all documents
- Filters in JavaScript
- Works for small datasets

## Current Status

✅ **App is functional** - Uses fallback methods when indexes aren't available
✅ **Error handling** - Graceful degradation when queries fail
✅ **Performance** - Optimized for both indexed and non-indexed scenarios

## Benefits of Creating Indexes

1. **Better Performance**: Faster queries for large datasets
2. **Reduced Costs**: Lower Firestore read costs
3. **Real-time Updates**: Proper ordering of data
4. **Scalability**: Handles growth in user base

## Testing

After creating indexes:
1. Wait 1-2 minutes for indexes to build
2. Restart the app
3. Check console logs for successful queries
4. Verify subscription data loads correctly

## Troubleshooting

If you still see index errors:
1. Verify the index was created successfully
2. Check that field names match exactly
3. Wait for index building to complete
4. Clear app cache and restart

The app will continue to work even without indexes, but creating them will improve performance significantly. 