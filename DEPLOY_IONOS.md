# Despliegue de DiscipCheck en Servidor IONOS VPS con SQLite

Este documento detalla la configuración y pasos para desplegar **DiscipCheck** bajo el subdominio:
👉 **`https://discicheck.lab-amprojs.es/`**

---

## 📌 Arquitectura del Despliegue

| Componente | Configuración |
|---|---|
| **Subdominio** | `discicheck.lab-amprojs.es` |
| **Servidor VPS (IONOS)** | `217.154.105.119` |
| **Directorio de la App** | `/var/www/discicheck` |
| **Base de Datos** | SQLite 3 en `/var/www/discicheck/data/discicheck.sqlite` (Modo WAL) |
| **Servidor Backend** | Node.js + Express en puerto **3001** (puerto 3000 ocupado por TabChurch) |
| **Frontend** | React 19 + Vite compilado en `dist/` y servido por Express |
| **Gestor de Procesos** | PM2 (`ecosystem.config.cjs`) |
| **Proxy Inverso & SSL** | Nginx + Certbot Let's Encrypt (HTTPS automático) |
| **CI/CD** | GitHub Actions (`.github/workflows/deploy.yml`) |

---

## Paso 1: Configurar el Registro DNS en IONOS

1. Inicia sesión en el panel de **IONOS** > **Dominios & SSL** > selecciona **`lab-amprojs.es`**.
2. Ve a la pestaña **DNS** y haz clic en **Añadir registro**:
   - **Tipo**: `A`
   - **Nombre de host (Host)**: `discicheck`
   - **Apunta a (Valor / IP)**: `217.154.105.119`
   - **TTL**: 1 hora (o predeterminado)
3. Guarda el registro. *(Tarda entre 2 y 10 minutos en propagarse)*.

---

## Paso 2: Configurar Nginx en el Servidor VPS

Conéctate por SSH a tu servidor IONOS:
```bash
ssh root@217.154.105.119
```

Crea el archivo de configuración para Nginx:
```bash
cat << 'EOF' > /etc/nginx/sites-available/discicheck.lab-amprojs.es
server {
    listen 80;
    server_name discicheck.lab-amprojs.es;

    client_max_body_size 20M;

    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
EOF
```

Activa el sitio y recarga Nginx:
```bash
ln -sf /etc/nginx/sites-available/discicheck.lab-amprojs.es /etc/nginx/sites-enabled/
nginx -t
systemctl reload nginx
```

---

## Paso 3: Activar Certificado SSL Gratuito (HTTPS)

Una vez que el DNS de `discicheck.lab-amprojs.es` esté apuntando al servidor, ejecuta en tu terminal SSH:
```bash
certbot --nginx -d discicheck.lab-amprojs.es
```

Certbot configurará automáticamente la redirección obligatoria a HTTPS y la renovación automática del certificado.

---

## Paso 4: Despliegue Inicial de la Aplicación

Si es la primera vez que clonas el repositorio en el servidor:
```bash
# 1. Crear directorio y clonar
sudo mkdir -p /var/www
sudo chown -R $USER:$USER /var/www
cd /var/www
git clone https://github.com/VilyaTanke/discicheck.git
cd discicheck

# 2. Crear directorio persistente para SQLite
mkdir -p data

# 3. Cargar Node.js (v20 o superior)
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"

# 4. Instalar dependencias y compilar
npm ci
npm run build

# 5. Iniciar servicio con PM2
pm2 start ecosystem.config.cjs
pm2 save
```

Verificar que ambos proyectos están corriendo en PM2:
```bash
pm2 status
```
Deberías ver:
- `tabchurch` en puerto 3000
- `discicheck` en puerto 3001

---

## Paso 5: Despliegues Automáticos con GitHub Actions

El flujo `.github/workflows/deploy.yml` ya está preparado. Utiliza los mismos secretos que ya tienes en GitHub para el servidor IONOS:
- `IONOS_HOST`: `217.154.105.119`
- `IONOS_USER`: `root` (o tu usuario SSH)
- `IONOS_SSH_KEY`: Tu clave privada SSH
- `IONOS_PORT`: `22`

Cada vez que hagas `git push origin main`, GitHub Actions desplegará la última versión automáticamente y reiniciará PM2 sin interrumpir la persistencia de la base de datos SQLite en `data/discicheck.sqlite`.

---

## 🛠️ Comandos Útiles de Mantenimiento

- **Ver logs en tiempo real**:
  ```bash
  pm2 logs discicheck
  ```
- **Reiniciar la aplicación**:
  ```bash
  pm2 restart discicheck
  ```
- **Hacer copia de respaldo de la base de datos SQLite**:
  ```bash
  cp /var/www/discicheck/data/discicheck.sqlite /var/www/discicheck/data/discicheck_backup_$(date +%F).sqlite
  ```
