// Métricas de k6 ejecutadas con el comando
// docker run --rm -i --add-host=host.docker.internal:host-gateway grafana/k6 run - < load-test.js
// !!SOLO PARA LOCAL, EN PRODUCCION NO HAY K6 PARA NO SOBRECARGAR EL SISTEMA NI USAR MAS CRÉDITOS DE LOS DEBIDOS
import http from 'k6/http';
import { sleep, check, group } from 'k6';
import { Rate } from 'k6/metrics';

// Métricas personalizadas para k6
export const errorRate = new Rate('errors');

export const options = {
  stages: [
    { duration: '10s', target: 5 },   // Calentamiento: 5 usuarios
    { duration: '30s', target: 20 },  // Carga normal: 20 usuarios
    { duration: '20s', target: 50 },  // Pico de tráfico: 50 usuarios
    { duration: '30s', target: 20 },  // Bajada
    { duration: '10s', target: 0 },   // Enfriamiento
  ],
  thresholds: {
    errors: ['rate<0.1'], // Menos del 10% de errores permitidos
    http_req_duration: ['p(95)<500'], // 95% de las peticiones deben ser < 500ms
  },
};

const BASE_URL = 'http://host.docker.internal:3000';

export default function () {
  // Escenario 1: Usuario visita endpoints públicos (INFO)
  group('Public Endpoints', () => {
    const responses = http.batch([
      ['GET', `${BASE_URL}/api/users`],
      ['GET', `${BASE_URL}/api/maps`],
    ]);
    
    check(responses[0], { 'status is 200': (r) => r.status === 200 });
    check(responses[1], { 'status is 200': (r) => r.status === 200 });
  });

  // Escenario 2: Usuario intenta acceder a recursos inexistentes (WARN - 404)
  if (Math.random() < 0.3) {
    group('404 Errors', () => {
      const res = http.get(`${BASE_URL}/api/maps/mapa-secreto-inexistente`);
      check(res, { 'status is 404': (r) => r.status === 404 });
    });
  }

  // Escenario 3: Simulación de Login fallido (WARN/ERROR - 401)
  if (Math.random() < 0.2) {
    group('Failed Login', () => {
      const payload = JSON.stringify({
        email: 'hacker@malicioso.com',
        password: 'wrongpassword',
      });
      const params = { headers: { 'Content-Type': 'application/json' } };
      const res = http.post(`${BASE_URL}/api/auth/login`, payload, params);
      
      check(res, { 'status is 401': (r) => r.status === 401 });
      errorRate.add(res.status !== 200 && res.status !== 401); // Contamos como error si no es 200 ni 401
    });
  }

  // Escenario 4: Simulación de Error de Servidor (ERROR - 500)
  // Nota: Esto requiere que el backend falle. Si no hay endpoint que falle,
  // esto generará 404s, pero sirve para generar tráfico "ruidoso".
  if (Math.random() < 0.05) {
     group('Chaos Monkey', () => {
         // Intentamos enviar basura para ver si algo explota
         const res = http.post(`${BASE_URL}/api/users`, '{"invalid_json":', { headers: { 'Content-Type': 'application/json' } });
         check(res, { 'status is 400 or 500': (r) => r.status >= 400 });
     });
  }

  sleep(1);
}
