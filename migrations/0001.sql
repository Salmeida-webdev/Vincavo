PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS tenants(id TEXT PRIMARY KEY, name TEXT NOT NULL, segment TEXT NOT NULL, settings TEXT NOT NULL DEFAULT '{}');
CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES tenants(id), name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, role TEXT NOT NULL, password_hash TEXT NOT NULL, client_id TEXT, active INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), expires INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS sessions_exp ON sessions(expires);
CREATE TABLE IF NOT EXISTS records(id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES tenants(id), kind TEXT NOT NULL, name TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'Ativo', data TEXT NOT NULL DEFAULT '{}', version INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS records_tenant_kind ON records(tenant_id,kind,updated_at);
CREATE TABLE IF NOT EXISTS inventory(id TEXT PRIMARY KEY REFERENCES records(id), tenant_id TEXT NOT NULL REFERENCES tenants(id), quantity INTEGER NOT NULL CHECK(quantity>=0), reserved INTEGER NOT NULL DEFAULT 0 CHECK(reserved>=0 AND reserved<=quantity));
CREATE TABLE IF NOT EXISTS reservations(id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL, order_id TEXT NOT NULL REFERENCES records(id), product_id TEXT NOT NULL REFERENCES inventory(id), quantity INTEGER NOT NULL CHECK(quantity>0), state TEXT NOT NULL CHECK(state IN ('reserved','used','released')), UNIQUE(tenant_id,order_id,product_id));
CREATE TRIGGER IF NOT EXISTS reserve_stock AFTER INSERT ON reservations WHEN NEW.state='reserved' BEGIN
 UPDATE inventory SET reserved=reserved+NEW.quantity WHERE id=NEW.product_id AND tenant_id=NEW.tenant_id;
 SELECT CASE WHEN changes()<>1 THEN RAISE(ABORT,'Produto inválido') END;
END;
CREATE TRIGGER IF NOT EXISTS change_reservation AFTER UPDATE OF state ON reservations WHEN OLD.state='reserved' AND NEW.state IN ('used','released') BEGIN
 UPDATE inventory SET reserved=reserved-OLD.quantity, quantity=quantity-CASE WHEN NEW.state='used' THEN OLD.quantity ELSE 0 END WHERE id=OLD.product_id AND tenant_id=OLD.tenant_id;
END;
CREATE TABLE IF NOT EXISTS movements(id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL, product_id TEXT NOT NULL, order_id TEXT, quantity INTEGER NOT NULL, type TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS payments(id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL, order_id TEXT NOT NULL, amount INTEGER NOT NULL CHECK(amount>0), method TEXT NOT NULL, created_at TEXT NOT NULL, operation_id TEXT NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS events(id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL, user_id TEXT, action TEXT NOT NULL, kind TEXT NOT NULL, record_id TEXT, detail TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS events_tenant ON events(tenant_id,created_at);
CREATE TABLE IF NOT EXISTS operations(id TEXT NOT NULL, tenant_id TEXT NOT NULL, user_id TEXT NOT NULL, result TEXT NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY(tenant_id,id));
CREATE TABLE IF NOT EXISTS readings(id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL, device_id TEXT NOT NULL, value REAL NOT NULL, metric TEXT NOT NULL, measured_at TEXT NOT NULL, received_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS readings_device_time ON readings(tenant_id,device_id,measured_at);
CREATE TABLE IF NOT EXISTS attachments(id TEXT PRIMARY KEY,tenant_id TEXT NOT NULL, record_id TEXT NOT NULL, name TEXT NOT NULL, mime TEXT NOT NULL, content TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS login_attempts(key TEXT PRIMARY KEY, count INTEGER NOT NULL, since INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS device_keys(device_id TEXT PRIMARY KEY REFERENCES records(id),tenant_id TEXT NOT NULL, key_hash TEXT NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS cash_sessions(id TEXT PRIMARY KEY,tenant_id TEXT NOT NULL,user_id TEXT NOT NULL,opening INTEGER NOT NULL,closing INTEGER,state TEXT NOT NULL,created_at TEXT NOT NULL,closed_at TEXT);
CREATE TABLE IF NOT EXISTS counters(tenant_id TEXT NOT NULL,kind TEXT NOT NULL,value INTEGER NOT NULL,PRIMARY KEY(tenant_id,kind));
CREATE TRIGGER IF NOT EXISTS visit_conflict_insert BEFORE INSERT ON records WHEN NEW.kind='visits' AND NEW.status NOT IN ('Cancelada','Finalizada') BEGIN
 SELECT CASE WHEN EXISTS(SELECT 1 FROM records r WHERE r.tenant_id=NEW.tenant_id AND r.kind='visits' AND r.status NOT IN ('Cancelada','Finalizada') AND json_extract(r.data,'$.technician')=json_extract(NEW.data,'$.technician') AND julianday(json_extract(r.data,'$.start')) < julianday(json_extract(NEW.data,'$.start'))+(coalesce(json_extract(NEW.data,'$.duration'),0)+coalesce(json_extract(NEW.data,'$.travelTime'),0))/1440.0 AND julianday(json_extract(NEW.data,'$.start')) < julianday(json_extract(r.data,'$.start'))+(coalesce(json_extract(r.data,'$.duration'),0)+coalesce(json_extract(r.data,'$.travelTime'),0))/1440.0) THEN RAISE(ABORT,'Conflito de agenda') END;
END;
CREATE TRIGGER IF NOT EXISTS visit_conflict_update BEFORE UPDATE ON records WHEN NEW.kind='visits' AND NEW.status NOT IN ('Cancelada','Finalizada') BEGIN
 SELECT CASE WHEN EXISTS(SELECT 1 FROM records r WHERE r.id<>NEW.id AND r.tenant_id=NEW.tenant_id AND r.kind='visits' AND r.status NOT IN ('Cancelada','Finalizada') AND json_extract(r.data,'$.technician')=json_extract(NEW.data,'$.technician') AND julianday(json_extract(r.data,'$.start')) < julianday(json_extract(NEW.data,'$.start'))+(coalesce(json_extract(NEW.data,'$.duration'),0)+coalesce(json_extract(NEW.data,'$.travelTime'),0))/1440.0 AND julianday(json_extract(NEW.data,'$.start')) < julianday(json_extract(r.data,'$.start'))+(coalesce(json_extract(r.data,'$.duration'),0)+coalesce(json_extract(r.data,'$.travelTime'),0))/1440.0) THEN RAISE(ABORT,'Conflito de agenda') END;
END;
CREATE TABLE IF NOT EXISTS mobile_stock(tenant_id TEXT NOT NULL,product_id TEXT NOT NULL,technician TEXT NOT NULL,quantity INTEGER NOT NULL CHECK(quantity>=0),PRIMARY KEY(tenant_id,product_id,technician));
CREATE TABLE IF NOT EXISTS mobile_moves(id TEXT PRIMARY KEY,tenant_id TEXT NOT NULL,product_id TEXT NOT NULL,technician TEXT NOT NULL,quantity INTEGER NOT NULL CHECK(quantity>0),type TEXT NOT NULL CHECK(type IN ('dispatch','return','use')),created_at TEXT NOT NULL);
CREATE TRIGGER IF NOT EXISTS mobile_move_apply AFTER INSERT ON mobile_moves BEGIN
 SELECT CASE WHEN NEW.type='dispatch' AND NOT EXISTS(SELECT 1 FROM inventory WHERE id=NEW.product_id AND tenant_id=NEW.tenant_id AND quantity-reserved>=NEW.quantity) THEN RAISE(ABORT,'Estoque insuficiente') END;
 SELECT CASE WHEN NEW.type<>'dispatch' AND NOT EXISTS(SELECT 1 FROM mobile_stock WHERE tenant_id=NEW.tenant_id AND product_id=NEW.product_id AND technician=NEW.technician AND quantity>=NEW.quantity) THEN RAISE(ABORT,'Carga insuficiente') END;
 UPDATE inventory SET reserved=reserved+CASE WHEN NEW.type='dispatch' THEN NEW.quantity ELSE -NEW.quantity END,quantity=quantity-CASE WHEN NEW.type='use' THEN NEW.quantity ELSE 0 END WHERE id=NEW.product_id AND tenant_id=NEW.tenant_id;
 INSERT INTO mobile_stock(tenant_id,product_id,technician,quantity) VALUES(NEW.tenant_id,NEW.product_id,NEW.technician,CASE WHEN NEW.type='dispatch' THEN NEW.quantity ELSE 0 END) ON CONFLICT(tenant_id,product_id,technician) DO UPDATE SET quantity=quantity+CASE WHEN NEW.type='dispatch' THEN NEW.quantity ELSE -NEW.quantity END;
 INSERT INTO movements(id,tenant_id,product_id,quantity,type,created_at) VALUES(NEW.id,NEW.tenant_id,NEW.product_id,NEW.quantity,NEW.type,NEW.created_at);
END;
CREATE TABLE IF NOT EXISTS purchase_receipts(id TEXT PRIMARY KEY,tenant_id TEXT NOT NULL,purchase_id TEXT NOT NULL,quantity INTEGER NOT NULL CHECK(quantity>0),created_at TEXT NOT NULL);
CREATE UNIQUE INDEX IF NOT EXISTS one_open_cash ON cash_sessions(tenant_id,user_id) WHERE state='open';
CREATE TRIGGER IF NOT EXISTS purchase_receive AFTER INSERT ON purchase_receipts BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM records WHERE id=NEW.purchase_id AND tenant_id=NEW.tenant_id AND kind='purchases' AND status IN ('Aprovada','Pedida','Parcialmente recebida')) THEN RAISE(ABORT,'Pedido indisponível') END;
 SELECT CASE WHEN (SELECT coalesce(sum(quantity),0) FROM purchase_receipts WHERE purchase_id=NEW.purchase_id AND tenant_id=NEW.tenant_id) > (SELECT json_extract(data,'$.quantity') FROM records WHERE id=NEW.purchase_id) THEN RAISE(ABORT,'Quantidade excedida') END;
 UPDATE inventory SET quantity=quantity+NEW.quantity WHERE tenant_id=NEW.tenant_id AND id=(SELECT json_extract(data,'$.productId') FROM records WHERE id=NEW.purchase_id);
 SELECT CASE WHEN changes()<>1 THEN RAISE(ABORT,'Produto inválido') END;
 INSERT INTO movements(id,tenant_id,product_id,quantity,type,created_at) SELECT NEW.id,NEW.tenant_id,json_extract(data,'$.productId'),NEW.quantity,'purchase',NEW.created_at FROM records WHERE id=NEW.purchase_id;
 UPDATE records SET status=CASE WHEN (SELECT sum(quantity) FROM purchase_receipts WHERE purchase_id=NEW.purchase_id)=json_extract(data,'$.quantity') THEN 'Recebida' ELSE 'Parcialmente recebida' END,version=version+1,updated_at=NEW.created_at WHERE id=NEW.purchase_id;
END;
CREATE TABLE IF NOT EXISTS attachment_visibility(attachment_id TEXT PRIMARY KEY REFERENCES attachments(id),shared INTEGER NOT NULL DEFAULT 0 CHECK(shared IN (0,1)));
