package org.example.backend.controller;

import org.example.backend.common.Result;
import org.example.backend.dto.CreateOrderRequest;
import org.example.backend.model.Order;
import org.example.backend.model.OrderItem;
import org.example.backend.model.Product;
import org.example.backend.model.User;
import org.example.backend.repository.ProductRepository;
import org.example.backend.repository.UserRepository;
import org.springframework.transaction.annotation.Transactional;
import org.example.backend.repository.OrderRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/orders")
@CrossOrigin(origins = "*")
public class OrderController {

    @Autowired
    private OrderRepository orderRepository;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private ProductRepository productRepository;

    private void attachUserUid(Order order) {
        if (order == null) {
            return;
        }
        userRepository.findById(order.getUserId()).ifPresent(u -> order.setUserUid(u.getUid()));
    }

    private Long getInternalUserId(String userIdStr) {
        if (userIdStr == null) return null;
        try {
            return Long.parseLong(userIdStr);
        } catch (NumberFormatException e) {
            Optional<User> user = userRepository.findByUid(userIdStr);
            return user.map(User::getId).orElse(null);
        }
    }

    @GetMapping
    public Result<List<Order>> getAll(@RequestParam(required = false) String userId) {
        if (userId != null) {
            Long internalId = getInternalUserId(userId);
            if (internalId == null) return Result.error(404, "User not found");
            List<Order> list = orderRepository.findByUserId(internalId);
            list.forEach(this::attachUserUid);
            return Result.success(list);
        }
        List<Order> all = orderRepository.findAll();
        all.forEach(this::attachUserUid);
        return Result.success(all);
    }

    @PostMapping
    @Transactional
    public Result<Order> create(@RequestBody CreateOrderRequest req) {
        System.out.println("=== 开始创建订单 ===");
        System.out.println("收到的订单数据: " + req);

        if (req == null || req.getUserId() == null || req.getUserId().isBlank()) {
            return Result.error(400, "用户不存在或未登录，请重新登录");
        }

        Long internalUserId = getInternalUserId(req.getUserId().trim());
        if (internalUserId == null || !userRepository.existsById(internalUserId)) {
            return Result.error(400, "用户不存在或未登录，请重新登录");
        }

        Order order = new Order();
        order.setUserId(internalUserId);
        order.setTotalAmount(req.getTotalAmount());
        if (req.getStatus() != null) {
            order.setStatus(req.getStatus());
        }
        order.setShippingAddress(req.getShippingAddress());
        order.setRecipientName(req.getRecipientName());
        order.setPhoneNumber(req.getPhoneNumber());
        order.setPaymentMethod(req.getPaymentMethod());

        if (req.getItems() != null && !req.getItems().isEmpty()) {
            List<OrderItem> orderItems = new ArrayList<>();
            for (CreateOrderRequest.OrderItemPayload p : req.getItems()) {
                OrderItem item = new OrderItem();
                item.setProductId(p.getProductId());
                item.setQuantity(p.getQuantity());
                item.setPriceAtPurchase(p.getPriceAtPurchase());
                item.setName(p.getName());
                orderItems.add(item);
            }
            order.setItems(orderItems);

            System.out.println("订单包含 " + order.getItems().size() + " 个商品");

            for (var item : order.getItems()) {
                System.out.println("处理订单项: " + item);

                if (item.getProductId() == null) {
                    return Result.error(400, "商品ID不能为空");
                }

                Optional<Product> productOpt = productRepository.findById(item.getProductId());
                if (productOpt.isEmpty()) {
                    return Result.error(400, "商品不存在: " + item.getName());
                }

                Product product = productOpt.get();
                System.out.println("找到商品: " + product.getName() + ", 当前库存: " + product.getStock());

                Integer currentStock = product.getStock();
                Integer requestedQuantity = item.getQuantity();

                if (currentStock == null) {
                    currentStock = 0;
                }
                if (requestedQuantity == null) {
                    requestedQuantity = 0;
                }

                System.out.println("库存检查 - 当前: " + currentStock + ", 请求: " + requestedQuantity);

                if (currentStock < requestedQuantity) {
                    return Result.error(400, "商品库存不足: " + item.getName() + " (库存: " + currentStock + ", 需求: " + requestedQuantity + ")");
                }

                int newStock = currentStock - requestedQuantity;
                product.setStock(newStock);
                Product savedProduct = productRepository.save(product);

                System.out.println("库存更新成功 - 商品: " + item.getName() +
                    ", 原库存: " + currentStock +
                    ", 减少: " + requestedQuantity +
                    ", 新库存: " + savedProduct.getStock());
            }
        }

        order.setOrderNo(UUID.randomUUID().toString().replace("-", ""));
        if (order.getItems() != null) {
            order.getItems().forEach(item -> item.setOrder(order));
        }

        Order savedOrder = orderRepository.save(order);
        System.out.println("=== 订单创建成功，订单号: " + savedOrder.getOrderNo() + " ===");
        attachUserUid(savedOrder);
        return Result.success(savedOrder);
    }

    @GetMapping("/{id}")
    public Result<Order> getById(@PathVariable Long id) {
        return orderRepository.findById(id).map(order -> {
            attachUserUid(order);
            return Result.success(order);
        }).orElseGet(() -> Result.error(404, "Order not found"));
    }

    @GetMapping("/by-order-no/{orderNo}")
    public Result<Order> getByOrderNo(@PathVariable String orderNo) {
        System.out.println("=== 查询订单详情 ===");
        System.out.println("订单号: " + orderNo);
        
        Optional<Order> orderOpt = orderRepository.findByOrderNo(orderNo);
        if (orderOpt.isEmpty()) {
            System.out.println("订单未找到: " + orderNo);
            return Result.error(404, "Order not found: " + orderNo);
        }
        
        System.out.println("订单查询成功: " + orderNo);
        Order order = orderOpt.get();
        attachUserUid(order);
        return Result.success(order);
    }

    @PutMapping("/{id}/status")
    public Result<Order> updateStatus(
            @PathVariable Long id, 
            @RequestParam Order.OrderStatus status,
            @RequestParam(required = false) Order.PaymentMethod paymentMethod) {
        return orderRepository.findById(id).map(order -> {
            order.setStatus(status);
            if (paymentMethod != null) {
                order.setPaymentMethod(paymentMethod);
            }
            Order saved = orderRepository.save(order);
            attachUserUid(saved);
            return Result.success(saved);
        }).orElseGet(() -> Result.error(404, "Order not found"));
    }

    @PutMapping("/by-order-no/{orderNo}/status")
    public Result<Order> updateStatusByOrderNo(
            @PathVariable String orderNo, 
            @RequestParam String status,
            @RequestParam(required = false) Order.PaymentMethod paymentMethod) {
        System.out.println("=== 更新订单状态 ===");
        System.out.println("订单号: " + orderNo + ", 新状态: " + status + ", 支付方式: " + paymentMethod);
        
        Optional<Order> orderOpt = orderRepository.findByOrderNo(orderNo);
        if (orderOpt.isEmpty()) {
            System.out.println("订单未找到: " + orderNo);
            return Result.error(404, "Order not found: " + orderNo);
        }
        
        Order order = orderOpt.get();
        try {
            Order.OrderStatus newStatus = Order.OrderStatus.valueOf(status.toLowerCase());
            order.setStatus(newStatus);
            if (paymentMethod != null) {
                order.setPaymentMethod(paymentMethod);
            }
            Order savedOrder = orderRepository.save(order);
            attachUserUid(savedOrder);
            System.out.println("订单状态更新成功: " + orderNo + " -> " + newStatus);
            return Result.success(savedOrder);
        } catch (IllegalArgumentException e) {
            System.out.println("无效的状态值: " + status);
            return Result.error(400, "无效的状态值: " + status);
        }
    }

    @PutMapping("/by-order-no/{orderNo}")
    public Result<Order> updateOrderByOrderNo(
            @PathVariable String orderNo, 
            @RequestBody Order updatedOrder) {
        System.out.println("=== 更新订单信息 ===");
        System.out.println("订单号: " + orderNo);
        
        Optional<Order> orderOpt = orderRepository.findByOrderNo(orderNo);
        if (orderOpt.isEmpty()) {
            System.out.println("订单未找到: " + orderNo);
            return Result.error(404, "Order not found: " + orderNo);
        }
        
        Order order = orderOpt.get();
        
        // 更新收货信息
        if (updatedOrder.getRecipientName() != null) {
            order.setRecipientName(updatedOrder.getRecipientName());
        }
        if (updatedOrder.getPhoneNumber() != null) {
            order.setPhoneNumber(updatedOrder.getPhoneNumber());
        }
        if (updatedOrder.getShippingAddress() != null) {
            order.setShippingAddress(updatedOrder.getShippingAddress());
        }
        
        Order savedOrder = orderRepository.save(order);
        attachUserUid(savedOrder);
        System.out.println("订单信息更新成功: " + orderNo);
        return Result.success(savedOrder);
    }

    /** 与 {@link #updateOrderByOrderNo} 相同，但使用数据库主键，兼容旧链接中的数字 ID */
    @PutMapping("/{id}/details")
    public Result<Order> updateOrderById(
            @PathVariable Long id,
            @RequestBody Order updatedOrder) {
        System.out.println("=== 按数字 ID 更新订单信息 === id=" + id);
        Optional<Order> orderOpt = orderRepository.findById(id);
        if (orderOpt.isEmpty()) {
            return Result.error(404, "Order not found");
        }
        Order order = orderOpt.get();
        if (updatedOrder.getRecipientName() != null) {
            order.setRecipientName(updatedOrder.getRecipientName());
        }
        if (updatedOrder.getPhoneNumber() != null) {
            order.setPhoneNumber(updatedOrder.getPhoneNumber());
        }
        if (updatedOrder.getShippingAddress() != null) {
            order.setShippingAddress(updatedOrder.getShippingAddress());
        }
        Order savedOrder = orderRepository.save(order);
        attachUserUid(savedOrder);
        return Result.success(savedOrder);
    }
}
