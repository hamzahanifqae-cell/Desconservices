// cPanel "Setup Node.js App" startup file for Desconservices.
// cPanel (Phusion Passenger) gives the app its port; Next.js' standalone server.js listens on it.
process.env.NODE_ENV = 'production';
// Some hosts put the machine name in HOSTNAME, which would make Next.js listen on the wrong address.
process.env.HOSTNAME = '0.0.0.0';
require('./server.js');
