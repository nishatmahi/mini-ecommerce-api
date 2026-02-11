npm install
# PGPASSWORD=password psql -h localhost -p 5432 -U postgres -c "CREATE DATABASE mahi_ecommerce_db;"
# PGPASSWORD=password psql -h localhost -p 5432 -U postgres -d mahi_ecommerce_db -f src/database/products.sql;
npm run migrate
npm run seed
