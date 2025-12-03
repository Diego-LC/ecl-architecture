// Métricas de k6 ejecutadas con el comando
// docker run --rm -i --add-host=host.docker.internal:host-gateway grafana/k6 run - < load-test.js
// !!SOLO PARA LOCAL, EN PRODUCCION NO HAY K6 PARA NO SOBRECARGAR EL SISTEMA NI USAR MAS CRÉDITOS DE LOS DEBIDOS
import http from 'k6/http';
import { sleep, check, group } from 'k6';
import { Rate, Counter } from 'k6/metrics';

// Métricas personalizadas
export const errorRate = new Rate('errors');
export const successfulLogins = new Counter('successful_logins');
export const mapsCreated = new Counter('maps_created');
export const failedLogins = new Counter('failed_logins');
export const registrationErrors = new Counter('registration_errors');

export const options = {
  stages: [
    { duration: '15s', target: 10 },  // Calentamiento
    { duration: '30s', target: 30 },  // Carga normal
    { duration: '20s', target: 60 },  // Pico de tráfico
    { duration: '30s', target: 30 },  // Bajada
    { duration: '15s', target: 0 },   // Enfriamiento
  ],
  thresholds: {
    errors: ['rate<0.15'],
    http_req_duration: ['p(95)<800'],
    successful_logins: ['count>0'],
  },
};

const BASE_URL = 'http://host.docker.internal:3000';
const params = { headers: { 'Content-Type': 'application/json' } };

// Datos de prueba realistas
const testUsers = [
  { email: 'test1@emergencias.cl', password: 'Test123!' },
  { email: 'test2@emergencias.cl', password: 'Test456!' },
  { email: 'admin@emergencias.cl', password: 'Admin789!' },
];

const testMaps = [
  {
    name: 'Centro de Acopio Providencia',
    description: 'Punto de recolección de ayuda',
    coordinates: JSON.stringify({ lat: -33.4372, lng: -70.6506 }),
    resources: ['ropa', 'comida', 'medicinas']
  },
  {
    name: 'Refugio Temporal Las Condes',
    description: 'Albergue para damnificados',
    coordinates: JSON.stringify({ lat: -33.4127, lng: -70.5830 }),
    resources: ['herramientas', 'comida']
  }
];

function generateRandomEmail() {
  return `user${Math.floor(Math.random() * 100000)}@test.com`;
}

export default function () {
  // Escenario 1: Navegación pública (40% de probabilidad)
  if (Math.random() < 0.4) {
    group('Public Navigation', () => {
      // Obtener todos los mapas
      const mapsRes = http.get(`${BASE_URL}/api/maps`);
      check(mapsRes, {
        'maps list retrieved': (r) => r.status === 200,
        'maps is array': (r) => Array.isArray(r.json()),
      });

      // Obtener contador de mapas
      const countRes = http.get(`${BASE_URL}/api/maps/points/count`);
      check(countRes, { 'count retrieved': (r) => r.status === 200 });

      // Obtener lista de usuarios
      const usersRes = http.get(`${BASE_URL}/api/users`);
      check(usersRes, { 'users list retrieved': (r) => r.status === 200 });

      // Obtener contador de usuarios
      const userCountRes = http.get(`${BASE_URL}/api/users/count`);
      check(userCountRes, { 'user count retrieved': (r) => r.status === 200 });
    });
  }

  // Escenario 2: Registro e inicio de sesión (20% de probabilidad)
  if (Math.random() < 0.2) {
    group('User Authentication', () => {
      const randomUser = testUsers[Math.floor(Math.random() * testUsers.length)];
      
      // Intentar login
      const loginPayload = JSON.stringify({
        email: randomUser.email,
        password: randomUser.password,
      });
      
      const loginRes = http.post(`${BASE_URL}/api/auth/login`, loginPayload, params);
      
      if (check(loginRes, { 'login successful': (r) => r.status === 200 })) {
        successfulLogins.add(1);
        
        // Si el login fue exitoso, simular operaciones autenticadas
        const token = loginRes.json('token');
        if (token) {
          const authParams = {
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            }
          };

          // Crear un nuevo mapa
          const randomMap = testMaps[Math.floor(Math.random() * testMaps.length)];
          const createMapRes = http.post(
            `${BASE_URL}/api/maps`,
            JSON.stringify(randomMap),
            authParams
          );
          
          if (check(createMapRes, { 'map created': (r) => r.status === 201 })) {
            mapsCreated.add(1);
          }
        }
      } else {
        errorRate.add(loginRes.status >= 500);
      }
    });
  }

  // Escenario 3: Errores de cliente (404, 400) - 10% de probabilidad
  if (Math.random() < 0.1) {
    group('Client Errors', () => {
      // Intentar acceder a un mapa inexistente
      const invalidMapRes = http.get(`${BASE_URL}/api/maps/mapa-inexistente-${Math.random()}`);
      check(invalidMapRes, { 'returns 400 for invalid ID': (r) => r.status === 400 });

      // Intentar acceder a un usuario inexistente
      const invalidUserRes = http.get(`${BASE_URL}/api/users/usuario-falso-${Math.random()}`);
      check(invalidUserRes, { 'returns 400 for invalid user ID': (r) => r.status === 400 });
    });
  }

  // Escenario 4: Login fallido - 10% de probabilidad
  if (Math.random() < 0.1) {
    group('Failed Authentication', () => {
      const badLoginPayload = JSON.stringify({
        email: 'hacker@malicioso.com',
        password: 'wrongpassword123',
      });
      
      const badLoginRes = http.post(`${BASE_URL}/api/auth/login`, badLoginPayload, params);
      if (check(badLoginRes, { 'login fails with 401': (r) => r.status === 401 })) {
        failedLogins.add(1);
      }
    });
  }

  // Escenario 5: Datos inválidos (Chaos) - 5% de probabilidad
  if (Math.random() < 0.05) {
    group('Invalid Data Chaos', () => {
      // JSON malformado
      const badJsonRes = http.post(
        `${BASE_URL}/api/maps`,
        '{"invalid_json":',
        params
      );
      check(badJsonRes, { 'rejects bad JSON': (r) => r.status === 400 });

      // Registro con datos incompletos
      const incompleteRegister = http.post(
        `${BASE_URL}/api/auth/register`,
        JSON.stringify({ email: 'incomplete@test.com' }),
        params
      );
      check(incompleteRegister, { 'rejects incomplete data': (r) => r.status >= 400 });
    });
  }

  // Escenario 6: Registro duplicado - 5% de probabilidad
  if (Math.random() < 0.05) {
    group('Duplicate Registration', () => {
      const email = generateRandomEmail();
      const payload = JSON.stringify({
        name: 'Duplicate User',
        email: email,
        password: 'Password123!',
        role: 'voluntario'
      });

      // Primer registro (debería ser exitoso)
      const res1 = http.post(`${BASE_URL}/api/auth/register`, payload, params);
      check(res1, { 'first registration success': (r) => r.status === 201 });

      // Segundo registro (debería fallar)
      const res2 = http.post(`${BASE_URL}/api/auth/register`, payload, params);
      if (check(res2, { 'duplicate registration fails (409)': (r) => r.status === 409 })) {
        registrationErrors.add(1);
      }
    });
  }

  // Escenario 7: Nombre de usuario inválido (números) - 5% de probabilidad
  if (Math.random() < 0.05) {
    group('Invalid Username', () => {
      const payload = JSON.stringify({
        name: 'User123', // Inválido, contiene números
        email: generateRandomEmail(),
        password: 'Password123!',
        role: 'voluntario'
      });

      const res = http.post(`${BASE_URL}/api/auth/register`, payload, params);
      check(res, { 'invalid name fails (400)': (r) => r.status === 400 });
    });
  }

  // Escenario 8: Tráfico basado en roles - 5% de probabilidad
  if (Math.random() < 0.05) {
    group('Role Based Traffic', () => {
      const roles = ['admin', 'creador', 'voluntario'];
      const role = roles[Math.floor(Math.random() * roles.length)];
      
      const email = generateRandomEmail();
      const password = 'RolePassword123!';
      
      // Registro
      const registerPayload = JSON.stringify({
        name: `Role ${role}`,
        email: email,
        password: password,
        role: role
      });
      
      const regRes = http.post(`${BASE_URL}/api/auth/register`, registerPayload, params);
      
      if (regRes.status === 201) {
        // Login inmediato
        const loginPayload = JSON.stringify({ email, password });
        const loginRes = http.post(`${BASE_URL}/api/auth/login`, loginPayload, params);
        
        check(loginRes, { [`login as ${role} success`]: (r) => r.status === 200 });
      }
    });
  }

  sleep(1);
}
