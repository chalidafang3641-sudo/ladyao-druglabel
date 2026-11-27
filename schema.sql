CREATE TABLE IF NOT EXISTS links (
  code TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO links (code, title, url) VALUES
  ('001', 'ยาหยอดตา', 'https://drive.google.com/file/d/1AGoXan8f-hJwXq5DgQFckhpS_EdXVM20/view'),
  ('002', 'ยาหยอดหู', 'https://drive.google.com/file/d/1SK1LHF49-jklTxt7cd5qCAtZXfOUcnc3/view'),
  ('003', 'ยาป้ายตา', 'https://drive.google.com/file/d/1SeybN6pMn6eHokiiapcHljpT6VA9qMAZ/view'),
  ('004', 'ยาพ่น MDI', 'https://drive.google.com/file/d/1XTqzpuT1JoDOb5oPRMiddMjeR6e6_Ywv/view'),
  ('005', 'ยาพ่นจมูก', 'https://drive.google.com/file/d/1jx6VwHj32d1z2be7aJSU8-btgZvMBrXY/view'),
  ('006', 'ยาอมใต้ลิ้น', 'https://drive.google.com/file/d/1n7n6_RlEYhUi8K5zpDgfzF99h9jC6rS0/view'),
  ('007', 'ยาเหน็บช่องคลอด', 'https://drive.google.com/file/d/11P9MJzwPrCcMVtHOKsKUEGBcQFFQqPrH/view'),
  ('008', 'ยาเหน็บทวารหนัก', 'https://drive.google.com/file/d/12-p3xnpGhgvd4I3EFR4nT2nrpFHLjmRb/view'),
  ('009', 'น้ำเกลือล้างจมูก', 'https://drive.google.com/file/d/1yOUm3uXpTga7infSf9WtjUO_HzWscGR4/view'),
  ('010', 'คำแนะนำการใช้ยาเหน็บช่องคลอด', 'https://drive.google.com/file/d/1lLjIrE2uV-pjZet-n4_vX1_ESh9hDYpQ/view');
