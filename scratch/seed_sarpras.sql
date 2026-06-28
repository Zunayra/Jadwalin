-- Script untuk mengubah role user sarpras@unpad.ac.id menjadi sarpras
-- PENTING: Kamu harus melakukan Register/Sign Up terlebih dahulu di halaman web dengan email "sarpras@unpad.ac.id" dan password "password123".
-- Setelah itu, jalankan script ini di Supabase SQL Editor.

UPDATE profiles 
SET 
  role = 'sarpras', 
  full_name = 'Admin Sarpras', 
  npm_nip = '197001011990031001' 
WHERE email = 'sarpras@unpad.ac.id';

-- Verifikasi hasilnya
SELECT id, email, full_name, role, npm_nip FROM profiles WHERE email = 'sarpras@unpad.ac.id';
