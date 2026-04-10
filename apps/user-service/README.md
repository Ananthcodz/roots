# User & Profile API Documentation

## Authentication Endpoints

### 1. Generate Test Token

* **Method:** `POST`
* **Endpoint:** `/generate-test-token`
* **Description:** Generate a JWT access token for testing purposes
* **Authentication:** Not Required
* **Request Body:**

  ```json
  {
    "userId": 1,
    "email": "user@example.com"
  }
  ```
* **Response:**

  ```json
  {
    "access_token": "jwt_token_here",
    "token_type": "Bearer",
    "expires_in": "7 days",
    "user": {
      "id": 1,
      "email": "user@example.com"
    }
  }
  ```

---

## User Endpoints

### 1. Get User Details

* **Method:** `GET`
* **Endpoint:** `/users/{userId}`
* **Description:** Get basic user details by ID
* **Authentication:** Required
* **Response:** User details object

### 2. Get All User Details

* **Method:** `GET`
* **Endpoint:** `/users/{userId}/full`
* **Description:** Get complete user details including extended information
* **Authentication:** Not Required
* **Response:** Full user details object

### 3. Update User Details

* **Method:** `PUT`
* **Endpoint:** `/users/me`
* **Description:** Update the authenticated user's details
* **Authentication:** Required
* **Request Body:**

  ```json
  {
    "fullName": "John Doe",
    "email": "john@example.com"
  }
  ```
* **Response:** Updated user details

---

## User Profile Endpoints

### 1. Get User Profile

* **Method:** `GET`
* **Endpoint:** `/users/{userId}/profile`
* **Description:** Get profile details by user ID
* **Authentication:** Not Required
* **Response:** User profile object

### 2. Update Profile by User ID

* **Method:** `PUT`
* **Endpoint:** `/users/{userId}/profile`
* **Description:** Update profile details for a specific user
* **Authentication:** Not Required
* **Request Body:**

  ```json
  {
    "bio": "Software Developer",
    "location": "Bangalore, India"
  }
  ```
* **Response:** Updated user profile

### 3. Update My Profile

* **Method:** `PUT`
* **Endpoint:** `/users/me/profile`
* **Description:** Update profile details of the authenticated user
* **Authentication:** Required
* **Request Body:**

  ```json
  {
    "bio": "Backend Engineer",
    "location": "Pune, India"
  }
  ```
* **Response:** Updated user profile

---

## Notes

* All authenticated endpoints require a JWT token in the header:

  ```
  Authorization: Bearer <access_token>
  ```
* Ensure request body validation using DTOs
