-- SmartHome Appliances Database Schema
CREATE DATABASE IF NOT EXISTS smarthome_db DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE smarthome_db;

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    uid VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    display_name VARCHAR(100),
    role ENUM('user', 'admin') DEFAULT 'user',
    photo_url LONGTEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Categories table
CREATE TABLE IF NOT EXISTS categories (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    icon VARCHAR(50)
);

-- Products table
CREATE TABLE IF NOT EXISTS products (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    stock INT NOT NULL DEFAULT 0,
    category_id BIGINT,
    images JSON,
    specs JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
);

-- Cart items table
CREATE TABLE IF NOT EXISTS cart_items (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- Orders table
CREATE TABLE IF NOT EXISTS orders (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_no VARCHAR(50) UNIQUE NOT NULL,
    user_id BIGINT NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    status ENUM('pending', 'paid', 'shipped', 'delivered', 'cancelled') DEFAULT 'pending',
    shipping_address VARCHAR(255) NOT NULL,
    recipient_name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(20) NOT NULL,
    payment_method ENUM('wechat', 'alipay', 'bank_card'),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Order items table
CREATE TABLE IF NOT EXISTS order_items (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    quantity INT NOT NULL,
    price_at_purchase DECIMAL(10, 2) NOT NULL,
    name VARCHAR(255) NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id)
);

-- Reviews table
CREATE TABLE IF NOT EXISTS reviews (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    product_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Insert initial categories
INSERT INTO categories (name, description, icon) VALUES 
('智能照明', '智能灯泡、灯带及控制器', 'Lamp'),
('安防监控', '摄像头、智能门锁及传感器', 'Shield'),
('智能家电', '扫地机器人、空气净化器等', 'Home'),
('影音娱乐', '智能电视、音箱、投屏器等', 'Music'),
('厨房电器', '电饭煲、净水器、烟灶套装等', 'Utensils'),
('环境电器', '空调、加湿器、除湿机等', 'Wind'),
('智能门锁', '指纹锁、密码锁、人脸识别锁', 'Lock'),
('清洁电器', '扫地机器人、洗地机、吸尘器等', 'Sparkles');

-- Insert initial products - 智能照明类
INSERT INTO products (name, description, price, stock, category_id, images, specs) VALUES 
('智能变频吸顶灯', '支持手机APP控制，无极调光调色，护眼无频闪。', 299.00, 50, 1, '["https://images.unsplash.com/photo-1565814329452-e1efa11c5b89?w=800&h=600&fit=crop"]', '{"功率": "36W", "色温": "3000K-6500K", "控制方式": "APP/语音"}'),
('智能LED灯泡套装', '1600万色调节，支持小爱同学语音控制，E27螺口。', 89.00, 100, 1, '["https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&h=600&fit=crop"]', '{"功率": "9W", "亮度": "800流明", "寿命": "25000小时"}'),
('智能灯带', '2米基础款可延长，音乐律动模式，氛围营造神器。', 149.00, 80, 1, '["https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&h=600&fit=crop"]', '{"长度": "2米", "延长": "最长10米", "特色": "音乐律动"}'),
('智能台灯Pro', '国AA级护眼，无蓝光危害，支持APP定时开关。', 199.00, 60, 1, '["https://images.unsplash.com/photo-1534073828943-f801091a7d58?w=800&h=600&fit=crop"]', '{"照度": "国AA级", "色温": "2700K-5000K", "功率": "12W"}'),
('智能夜灯', '人体感应，光感自动开关，磁吸设计，续航180天。', 49.00, 200, 1, '["https://images.unsplash.com/photo-1565814329452-e1efa11c5b89?w=800&h=600&fit=crop"]', '{"感应": "人体+光线", "供电": "电池/插电", "续航": "180天"}'),

-- 安防监控类
('4K超清智能摄像头', '360度全景监控，AI人形检测，红外夜视。', 199.00, 30, 2, '["https://images.unsplash.com/photo-1557324232-b8917d3c3dcb?w=800&h=600&fit=crop"]', '{"分辨率": "4K", "存储方式": "云端/内存卡", "夜视距离": "10米"}'),
('智能门铃套装', '1080P高清，双向语音，访客留言，手机远程查看。', 299.00, 40, 2, '["https://images.unsplash.com/photo-1558002038-1055907df827?w=800&h=600&fit=crop"]', '{"分辨率": "1080P", "视角": "160°广角", "电池": "5200mAh"}'),
('智能烟雾报警器', '高灵敏光电传感器，手机远程报警，消防认证。', 79.00, 150, 2, '["https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&h=600&fit=crop"]', '{"传感器": "光电式", "报警": "声光+APP", "认证": "CCCF"}'),
('智能燃气报警器', '检测天然气/一氧化碳，高分贝报警，自动切断阀门。', 129.00, 100, 2, '["https://images.unsplash.com/photo-1558002038-1055907df827?w=800&h=600&fit=crop"]', '{"检测气体": "CH4/CO", "报警": ">85dB", "联动": "机械手"}'),
('智能水浸传感器', '检测漏水溢水，手机即时推送，IP67防水等级。', 59.00, 120, 2, '["https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=800&h=600&fit=crop"]', '{"检测": "水位感应", "防水": "IP67", "电池": "CR2032"}'),

-- 智能家电类
('扫拖机器人Pro', 'LDS激光导航，4000Pa大吸力，自动集尘，扫拖一体。', 2499.00, 25, 3, '["https://images.unsplash.com/photo-1589820296156-2454bbe6a8a0?w=800&h=600&fit=crop"]', '{"吸力": "4000Pa", "续航": "180分钟", "尘盒": "自动集尘"}'),
('空气净化器4Pro', '除甲醛PM2.5，OLED显示屏，静音睡眠模式。', 899.00, 35, 3, '["https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=800&h=600&fit=crop"]', '{"CADR": "500m³/h", "适用面积": "35-60㎡", "噪音": "32dB"}'),
('智能电风扇', '直流变频，100档风速，自然风模式，语音控制。', 299.00, 45, 3, '["https://images.unsplash.com/photo-1565814329452-e1efa11c5b89?w=800&h=600&fit=crop"]', '{"功率": "15W", "风速": "100档", "摇头": "140°"}'),
('智能除湿机', '日除湿量22L，智能恒湿，干衣模式，APP远程控制。', 1299.00, 20, 3, '["https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=800&h=600&fit=crop"]', '{"除湿量": "22L/天", "水箱": "4.5L", "适用": "40-80㎡"}'),
('智能加湿器', 'UV-C杀菌，恒湿功能，4L大容量，静音运行。', 199.00, 60, 3, '["https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=800&h=600&fit=crop"]', '{"容量": "4L", "加湿量": "350ml/h", "杀菌": "UV-C"}'),
('智能电暖器', '石墨烯发热，即开即热，IPX4防水，浴室可用。', 399.00, 40, 3, '["https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=800&h=600&fit=crop"]', '{"功率": "2200W", "发热体": "石墨烯", "防水": "IPX4"}'),
('智能窗帘电机', '静音电机，定时开合，支持手拉启动，锂电池供电。', 499.00, 30, 3, '["https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&h=600&fit=crop"]', '{"承重": "50kg", "噪音": "<30dB", "供电": "锂电池/插电"}'),
('智能插座套装', '远程开关，电量统计，过载保护，3个装。', 79.00, 200, 3, '["https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&h=600&fit=crop"]', '{"最大功率": "2500W", "功能": "定时/统计", "数量": "3个"}'),

-- 影音娱乐类
('智能电视EA55', '4K超清，金属全面屏，远场语音，智能投屏。', 1999.00, 20, 4, '["https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?w=800&h=600&fit=crop"]', '{"屏幕": "55英寸", "分辨率": "4K", "系统": "智能系统"}'),
('智能音箱Pro', '360度环绕音效，支持语音助手，智能家居控制中心。', 299.00, 50, 4, '["https://images.unsplash.com/photo-1545454675-3531b543be5d?w=800&h=600&fit=crop"]', '{"功率": "12W", "连接": "WiFi/蓝牙", "麦克风": "6阵列"}'),
('智能投影仪', '1080P全高清，自动对焦，内置音响，便携设计。', 2499.00, 15, 4, '["https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=800&h=600&fit=crop"]', '{"分辨率": "1080P", "亮度": "800ANSI", "投射比": "1.2:1"}'),
('电视盒子4S', '4K HDR，2+8G大存储，语音遥控，海量内容。', 299.00, 80, 4, '["https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?w=800&h=600&fit=crop"]', '{"分辨率": "4K HDR", "存储": "2+8GB", "遥控": "蓝牙语音"}'),
('智能 soundbar', '虚拟环绕声，蓝牙5.0，壁挂/桌面两用。', 499.00, 30, 4, '["https://images.unsplash.com/photo-1545454675-3531b543be5d?w=800&h=600&fit=crop"]', '{"功率": "30W", "声道": "2.1虚拟", "连接": "蓝牙5.0"}'),

-- 厨房电器类
('智能电饭煲', 'IH电磁加热，3L容量，APP智能菜谱，24小时预约。', 399.00, 40, 5, '["https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=800&h=600&fit=crop"]', '{"容量": "3L", "加热": "IH电磁", "功率": "1100W"}'),
('智能净水器', 'RO反渗透，600G大通量，智能换芯提醒，直饮标准。', 1499.00, 25, 5, '["https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=800&h=600&fit=crop"]', '{"通量": "600G", "过滤": "RO反渗透", "废水比": "2:1"}'),
('智能破壁机', '八叶精钢刀头，加热破壁，12小时预约，一键清洗。', 299.00, 35, 5, '["https://images.unsplash.com/photo-1570222094114-d054a817e56b?w=800&h=600&fit=crop"]', '{"功率": "1000W", "容量": "1.75L", "转速": "30000转"}'),
('智能空气炸锅', '4.5L大容量，无油健康炸，预设菜单，APP远程控制。', 299.00, 45, 5, '["https://images.unsplash.com/photo-1626147116986-4601771470a6?w=800&h=600&fit=crop"]', '{"容量": "4.5L", "功率": "1500W", "温度": "80-200℃"}'),
('智能电水壶', '304不锈钢，恒温保温，手机远程烧水，LED显示。', 199.00, 60, 5, '["https://images.unsplash.com/photo-1544227369-6e166c57d091?w=800&h=600&fit=crop"]', '{"容量": "1.7L", "材质": "304不锈钢", "保温": "12小时"}'),
('智能烟灶套装', '侧吸油烟机+燃气灶，烟灶联动，挥手控制。', 2499.00, 15, 5, '["https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=800&h=600&fit=crop"]', '{"风量": "21m³/min", "火力": "5.0kW", "控制": "挥手感应"}'),
('智能洗碗机', '8套容量，高温除菌，智能烘干，节水节能。', 1999.00, 20, 5, '["https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=800&h=600&fit=crop"]', '{"容量": "8套", "洗涤": "70℃高温", "烘干": "热风烘干"}'),
('智能微波炉', '23L容量，智能解冻，预设菜单，平板加热。', 499.00, 30, 5, '["https://images.unsplash.com/photo-1570222094114-d054a817e56b?w=800&h=600&fit=crop"]', '{"容量": "23L", "功率": "800W", "特色": "智能解冻"}'),

-- 环境电器类
('智能空调1.5匹', '新一级能效，全直流变频，智能自清洁，语音控制。', 2499.00, 20, 6, '["https://images.unsplash.com/photo-1585338107529-13afc5f02586?w=800&h=600&fit=crop"]', '{"匹数": "1.5匹", "能效": "新一级", "制冷": "3500W"}'),
('新风系统', '150m³/h新风量，除霾除醛，热交换，静音运行。', 2999.00, 10, 6, '["https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=800&h=600&fit=crop"]', '{"风量": "150m³/h", "过滤": "H13级HEPA", "热交换": "全热交换"}'),
('智能浴霸', '风暖+照明+换气三合一，智能恒温，干燥除湿。', 599.00, 25, 6, '["https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=800&h=600&fit=crop"]', '{"功率": "2400W", "功能": "风暖/照明/换气", "控制": "触控/APP"}'),
('智能温控器', '水暖/电暖通用，编程定时，节能省气，APP控制。', 299.00, 40, 6, '["https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&h=600&fit=crop"]', '{"类型": "水暖/电暖", "精度": "±0.5℃", "编程": "7天24时段"}'),
('智能风扇灯', '风扇+照明二合一，6档风速，正反转，静音电机。', 499.00, 35, 6, '["https://images.unsplash.com/photo-1565814329452-e1efa11c5b89?w=800&h=600&fit=crop"]', '{"风速": "6档", "照明": "36W LED", "尺寸": "42英寸"}'),

-- 智能门锁类
('智能指纹锁Pro', '半导体指纹，虚位密码，C级锁芯，远程开锁。', 1299.00, 30, 7, '["https://images.unsplash.com/photo-1558002038-1055907df827?w=800&h=600&fit=crop"]', '{"识别": "半导体指纹", "锁芯": "C级", "开锁": "指纹/密码/钥匙/APP"}'),
('人脸识别智能锁', '3D结构光人脸识别，红外夜视，金融级安全。', 1999.00, 20, 7, '["https://images.unsplash.com/photo-1558002038-1055907df827?w=800&h=600&fit=crop"]', '{"识别": "3D结构光", "存储": "50张人脸", "电池": "5000mAh"}'),
('全自动智能锁', '推拉式设计，自动上锁，门铃功能，防猫眼开启。', 999.00, 40, 7, '["https://images.unsplash.com/photo-1558002038-1055907df827?w=800&h=600&fit=crop"]', '{"类型": "全自动", "锁体": "电子锁体", "报警": "防撬/试错"}'),
('智能门锁猫眼版', '集成电子猫眼，1080P可视对讲，逗留抓拍。', 1499.00, 25, 7, '["https://images.unsplash.com/photo-1558002038-1055907df827?w=800&h=600&fit=crop"]', '{"猫眼": "1080P", "对讲": "双向语音", "抓拍": "逗留检测"}'),
('智能抽屉锁', '指纹/蓝牙开锁，适用于抽屉/柜门，安装简便。', 199.00, 100, 7, '["https://images.unsplash.com/photo-1558002038-1055907df827?w=800&h=600&fit=crop"]', '{"开锁": "指纹/蓝牙", "电池": "2节AAA", "适用": "抽屉/柜门"}'),

-- 清洁电器类
('扫拖机器人2S', '视觉导航，2500Pa吸力，电控水箱，APP分区清扫。', 1299.00, 35, 8, '["https://images.unsplash.com/photo-1589820296156-2454bbe6a8a0?w=800&h=600&fit=crop"]', '{"导航": "视觉导航", "吸力": "2500Pa", "水箱": "电控水箱"}'),
('无线吸尘器', '150AW大吸力，60分钟续航，多刷头配置，除螨功能。', 899.00, 40, 8, '["https://images.unsplash.com/photo-1558317374-067fb5f30001?w=800&h=600&fit=crop"]', '{"吸力": "150AW", "续航": "60分钟", "配件": "5种刷头"}'),
('智能洗地机', '吸拖洗一体，自清洁烘干，电解水除菌，牵引助力。', 2499.00, 20, 8, '["https://images.unsplash.com/photo-1589820296156-2454bbe6a8a0?w=800&h=600&fit=crop"]', '{"功能": "吸拖洗一体", "自清洁": "自动", "除菌": "电解水"}'),
('擦窗机器人', '真空吸附，智能规划路径，自动喷水，安全绳设计。', 1499.00, 15, 8, '["https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=800&h=600&fit=crop"]', '{"吸附": "真空吸附", "清洁": "自动喷水", "安全": "安全绳"}'),
('除螨仪', '高频拍打，UV杀菌，HEPA过滤，适合床品沙发。', 299.00, 50, 8, '["https://images.unsplash.com/photo-1558317374-067fb5f30001?w=800&h=600&fit=crop"]', '{"拍打": "12000次/分", "杀菌": "UV-C", "过滤": "HEPA"}'),
('智能垃圾桶', '感应开盖，自动打包，臭氧除臭，长续航电池。', 299.00, 45, 8, '["https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=800&h=600&fit=crop"]', '{"容量": "15L", "开盖": "红外感应", "功能": "自动打包"}');

-- Insert initial admin user (password is 'admin', hashed version if using security, but for now plaintext or simple)
INSERT INTO users (uid, email, password, display_name, role, photo_url) VALUES 
('admin-123', 'admin@smarthome.com', 'admin', '系统管理员', 'admin', 'https://api.dicebear.com/7.x/pixel-art/svg?seed=admin-123');
