# 智能家居商城系统 (Smart Home Appliances Store)

一个基于 Spring Boot + React 的全栈电商应用，提供智能家居产品的在线购买、订单管理、用户管理等功能。

## 技术栈

### 后端 (Backend)
- **框架**: Spring Boot 3.4.1
- **JDK**: Java 17
- **数据库**: MySQL
- **ORM**: Spring Data JPA + Hibernate
- **构建工具**: Maven
- **其他**: Lombok, Validation

### 前端 (Frontend)
- **框架**: React 19
- **构建工具**: Vite 6
- **样式**: Tailwind CSS 4
- **路由**: React Router DOM 7
- **图标**: Lucide React
- **动画**: Motion
- **其他**: Firebase, Recharts

## 项目结构

```
smart_appliants/
├── backend/                          # 后端项目
│   ├── src/main/java/org/example/backend/
│   │   ├── common/                   # 通用类
│   │   │   └── Result.java           # 统一响应结果
│   │   ├── config/                   # 配置类
│   │   │   └── WebConfig.java        # Web 配置（跨域等）
│   │   ├── controller/               # 控制器层
│   │   │   ├── AuthController.java   # 认证接口
│   │   │   ├── ProductController.java # 商品接口
│   │   │   ├── OrderController.java  # 订单接口
│   │   │   ├── CartController.java   # 购物车接口
│   │   │   ├── UserController.java   # 用户接口
│   │   │   ├── CategoryController.java # 分类接口
│   │   │   ├── AddressController.java # 地址接口
│   │   │   ├── ReviewController.java # 评价接口
│   │   │   └── UploadController.java # 文件上传接口
│   │   ├── dto/                      # 数据传输对象
│   │   │   ├── AddressRequest.java
│   │   │   └── UploadImageRequest.java
│   │   ├── model/                    # 实体类
│   │   │   ├── User.java             # 用户
│   │   │   ├── Product.java          # 商品
│   │   │   ├── Category.java         # 分类
│   │   │   ├── Order.java            # 订单
│   │   │   ├── OrderItem.java        # 订单项
│   │   │   ├── CartItem.java         # 购物车项
│   │   │   ├── Address.java          # 地址
│   │   │   └── Review.java           # 评价
│   │   ├── repository/               # 数据访问层
│   │   │   ├── UserRepository.java
│   │   │   ├── ProductRepository.java
│   │   │   └── ...
│   │   └── BackendApplication.java   # 启动类
│   ├── src/main/resources/
│   │   └── application.properties    # 配置文件
│   ├── pom.xml                       # Maven 配置
│   └── db.sql                        # 数据库初始化脚本
│
├── smarthome-appliances/             # 前端项目
│   ├── src/
│   │   ├── components/               # 组件
│   │   │   ├── Navbar.tsx            # 导航栏
│   │   │   ├── ProductCard.tsx       # 商品卡片
│   │   │   ├── ProductForm.tsx       # 商品表单
│   │   │   ├── AddressManager.tsx    # 地址管理
│   │   │   ├── ErrorBoundary.tsx     # 错误边界
│   │   │   └── PartnerLogos.tsx      # 合作伙伴
│   │   ├── context/                  # React Context
│   │   │   ├── AuthContext.tsx       # 认证上下文
│   │   │   ├── CartContext.tsx       # 购物车上下文
│   │   │   └── ProductContext.tsx    # 商品上下文
│   │   ├── pages/                    # 页面
│   │   │   ├── Home.tsx              # 首页
│   │   │   ├── Products.tsx          # 商品列表
│   │   │   ├── ProductDetail.tsx     # 商品详情
│   │   │   ├── Cart.tsx              # 购物车
│   │   │   ├── Login.tsx             # 登录
│   │   │   ├── Register.tsx          # 注册
│   │   │   ├── Profile.tsx           # 个人中心
│   │   │   ├── Categories.tsx        # 分类
│   │   │   ├── OrderDetail.tsx       # 订单详情
│   │   │   └── admin/                # 后台管理
│   │   │       ├── AdminDashboard.tsx
│   │   │       ├── AdminProducts.tsx
│   │   │       ├── AdminOrders.tsx
│   │   │       ├── AdminUsers.tsx
│   │   │       ├── AdminCategories.tsx
│   │   │       └── AdminAnalytics.tsx
│   │   ├── services/                 # API 服务
│   │   │   ├── authService.ts
│   │   │   ├── productService.ts
│   │   │   ├── orderService.ts
│   │   │   ├── addressService.ts
│   │   │   └── reviewService.ts
│   │   ├── lib/                      # 工具函数
│   │   │   ├── utils.ts
│   │   │   └── toast.ts
│   │   ├── App.tsx                   # 根组件
│   │   ├── main.tsx                  # 入口文件
│   │   ├── index.css                 # 全局样式
│   │   ├── types.ts                  # TypeScript 类型
│   │   └── firebase.ts               # Firebase 配置
│   ├── public/                       # 静态资源
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
│
├── img/                              # 图片资源
├── uploads/                          # 上传文件目录
└── README.md
```

## 项目流程

### 用户流程
1. **注册/登录**: 用户通过邮箱/密码注册或登录
2. **浏览商品**: 查看商品列表，支持分类筛选和搜索
3. **商品详情**: 查看商品详细信息、评价
4. **购物车**: 添加商品到购物车，修改数量
5. **下单**: 选择地址，确认订单，完成支付
6. **订单管理**: 查看订单状态，确认收货，评价商品
7. **个人中心**: 管理个人信息、收货地址

### 管理员流程
1. **后台登录**: 使用管理员账号登录
2. **商品管理**: 添加、编辑、删除商品
3. **订单管理**: 查看所有订单，处理发货
4. **用户管理**: 查看用户信息
5. **分类管理**: 管理商品分类
6. **数据分析**: 查看销售统计

### 系统架构流程
```
用户浏览器
    ↓
React 前端 (Vite)
    ↓ HTTP 请求
Spring Boot 后端
    ↓
MySQL 数据库
```

## 环境要求

- **JDK**: 17 或更高版本
- **Node.js**: 18 或更高版本
- **MySQL**: 8.0 或更高版本
- **Maven**: 3.6 或更高版本

## 启动方式

### 1. 数据库配置

1. 安装并启动 MySQL 服务
2. 创建数据库（可选，应用会自动创建）:
   ```sql
   CREATE DATABASE smarthome_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
3. 修改数据库配置（如果需要）:
   编辑 `backend/src/main/resources/application.properties`:
   ```properties
   spring.datasource.username=your_username
   spring.datasource.password=your_password
   ```

### 2. 启动后端服务

```bash
# 进入后端目录
cd backend

# 方式一：使用 Maven 插件（推荐）
./mvnw spring-boot:run

# 方式二：Windows 使用 mvnw.cmd
mvnw.cmd spring-boot:run

# 方式三：先打包再运行
./mvnw clean package
java -jar target/backend-0.0.1-SNAPSHOT.jar
```

后端服务启动后，访问:
- API 地址: http://localhost:8080
- 健康检查: http://localhost:8080/actuator/health

### 3. 启动前端服务

```bash
# 进入前端目录
cd smarthome-appliances

# 安装依赖（首次运行）
npm install

# 启动开发服务器
npm run dev
```

前端服务启动后，访问:
- 应用地址: http://localhost:3000

### 4. 访问应用

- **用户端**: http://localhost:3000
- **管理员端**: http://localhost:3000 (使用管理员账号登录)
- **后端 API**: http://localhost:8080

## 常用命令

### 后端命令
```bash
# 清理并编译
./mvnw clean compile

# 运行测试
./mvnw test

# 打包
./mvnw clean package

# 跳过测试打包
./mvnw clean package -DskipTests
```

### 前端命令
```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build

# 预览生产版本
npm run preview

# 类型检查
npm run lint
```

## 项目特色

- 🛡️ **JWT 认证**: 安全的用户认证机制
- 🛒 **完整购物流程**: 从浏览到下单的全流程
- 📊 **后台管理**: 功能完善的管理后台
- 📱 **响应式设计**: 适配各种设备
- 🎨 **现代化 UI**: 使用 Tailwind CSS 构建
- 🚀 **高性能**: Vite 构建，快速热更新

## 开发团队

- 前端: React + TypeScript + Tailwind CSS
- 后端: Spring Boot + JPA + MySQL

## 许可证

MIT License