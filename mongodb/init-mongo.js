// MongoDB initialization script for emergenciaschile
const targetDb = process.env.MONGO_INITDB_DATABASE || 'emergenciaschile';
const mongoAppUsername = process.env.MONGO_APP_USERNAME || 'emergencias_user';
const mongoAppPassword = process.env.MONGO_APP_PASSWORD || 'emergencias_pass';

db = db.getSiblingDB(targetDb);

db.createUser({
  user: mongoAppUsername,
  pwd: mongoAppPassword,
  roles: [{ role: 'readWrite', db: targetDb }]
});

db.createCollection('users');
db.createCollection('emergency_points');
db.createCollection('reports');

db.users.createIndex({ email: 1 }, { unique: true });
db.users.createIndex({ createdAt: 1 });

db.emergency_points.createIndex({ location: '2dsphere' });
db.emergency_points.createIndex({ type: 1 });
db.emergency_points.createIndex({ status: 1 });
db.emergency_points.createIndex({ createdAt: 1 });

db.reports.createIndex({ user_id: 1 });
db.reports.createIndex({ point_id: 1 });
db.reports.createIndex({ createdAt: 1 });

if (db.users.countDocuments() === 0) {
  db.users.insertMany([
    {
      name: 'Administrador',
      email: 'admin@emergenciaschile.cl',
      role: 'admin',
      createdAt: new Date(),
      active: true
    },
    {
      name: 'Usuario Voluntario',
      email: 'voluntario@emergenciaschile.cl',
      role: 'volunteer',
      createdAt: new Date(),
      active: true
    }
  ]);
}

print('emergenciaschile database initialized');
