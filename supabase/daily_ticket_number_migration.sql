-- ====================================================================
-- Jenaka Coffee POS & KDS — Daily Sequential Ticket Number Migration
-- ====================================================================

-- Hapus batasan UNIQUE global pada ticket_number
-- Hal ini memungkinkan nomor antrean harian (#001, #002, ...) me-reset setiap hari baru
-- secara rapi tanpa menimbulkan konflik duplikasi data dengan hari-hari sebelumnya.
ALTER TABLE public.transactions DROP CONSTRAINT IF EXISTS transactions_ticket_number_key;
