CREATE DATABASE IF NOT EXISTS acreditacion CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE acreditacion;

CREATE TABLE administradores (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario VARCHAR(50) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL
);

CREATE TABLE servicios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  descripcion TEXT NOT NULL,
  icono VARCHAR(100),
  precio DECIMAL(10, 2)
);

CREATE TABLE consultas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  telefono VARCHAR(30),
  asunto VARCHAR(150) NOT NULL,
  mensaje TEXT NOT NULL,
  fecha DATETIME DEFAULT CURRENT_TIMESTAMP,
  leida BOOLEAN DEFAULT FALSE,
  servicio_id INT,
  
  FOREIGN KEY (servicio_id) REFERENCES servicios(id) ON DELETE SET NULL
);

INSERT INTO administradores (usuario, password) VALUES 
('admin', 'admin123');

INSERT INTO servicios (nombre, descripcion, icono, precio) VALUES
('Mantenimiento preventivo y correctivo', 'Tareas de limpieza, optimización y revisión de equipos, junto con acciones para detectar y solucionar fallas y recomendar medidas de respaldo.', 'bi-tools', 15000.00),
('Asistencia técnica de hardware y software', 'Diagnóstico y resolución de problemas relacionados con los componentes físicos de los equipos y el funcionamiento de los programas instalados.', 'bi-wrench', NULL),
('Asistencia informática', 'Atención y soporte presencial o remoto para resolver consultas e inconvenientes de uso, con seguimiento de casos, capacitaciones y guías.', 'bi-headset', NULL),
('Armado y actualización de equipos', 'Asesoramiento y asistencia para el armado de computadoras, reemplazo de componentes y actualización de hardware según tus necesidades.', 'bi-pc-display', 25000.00),
('Instalación y configuración de redes', 'Instalación y configuración de redes para hogares, locales comerciales y PyMEs, garantizando una conexión adecuada entre dispositivos.', 'bi-router', NULL),
('Instalación, configuración y actualización de software', 'Asistencia para instalar, configurar y mantener actualizados los programas necesarios para el correcto funcionamiento de los equipos.', 'bi-window-desktop', 12000.00),
('Asesoramiento técnico personalizado', 'Orientación sobre equipos, componentes, software y soluciones informáticas adaptadas a las necesidades y posibilidades de cada cliente.', 'bi-chat-dots', NULL);
