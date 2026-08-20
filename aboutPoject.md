React Native Team Lead – Take-Home 
Assignment 
Objective 
Build a Cross-Platform Task Management App with: 
● Authentication 
● Offline data storage and sync 
● Push notifications 
● Modular architecture 
Duration: 2-3 Days 
Requirements 
1. Features 
1. Authentication 
○ Sign Up & Login using Firebase Authentication (email/password). 
○ Persist user session. 
2. Task Management 
○ Add, edit, delete tasks. 
○ Mark tasks as complete/incomplete. 
○ Tasks should be stored locally and sync to firestore when online. 
3. Offline Support 
○ Use a local DB (Realm or SQLite). 
○ Changes made offline should sync when connectivity is restored. 
4. Push Notifications 
○ Local push for task reminders. 
○ (Bonus) Server push using Firebase Cloud Messaging. 
5. Multi-Environment Config 
○ Support dev, staging, and production environments. 
6. Theming 
○ Implement dark/light mode. 
7. State Management 
○ Use Redux Toolkit 
8. Navigation 
○ Use React Navigation with a proper structure (Auth Stack, App Stack). 
2. Technical Expectations 
● Folder Structure: Scalable, modular, and production-ready. 
● Performance Optimizations: 
○ FlatList optimizations for task listing. 
○ Lazy loading of screens. 
3. Deliverables 
● GitHub repository with: 
○ Source code. 
○ README explaining: 
■ Architecture choice 
■ Libraries used 
■ How to run the app in each environment 
■ Known limitations 
● Sample .env files for each environment. 