package org.example.backend.controller;

import org.example.backend.common.Result;
import org.example.backend.model.CartItem;
import org.example.backend.model.User;
import org.example.backend.repository.CartItemRepository;
import org.example.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/cart")
@CrossOrigin(origins = "*")
public class CartController {

    @Autowired
    private CartItemRepository cartItemRepository;

    @Autowired
    private UserRepository userRepository;

    private Long getInternalUserId(String userIdStr) {
        try {
            return Long.parseLong(userIdStr);
        } catch (NumberFormatException e) {
            Optional<User> user = userRepository.findByUid(userIdStr);
            return user.map(User::getId).orElse(null);
        }
    }

    @GetMapping("/{userId}")
    public Result<List<CartItem>> getByUserId(@PathVariable String userId) {
        Long internalId = getInternalUserId(userId);
        if (internalId == null) return Result.error(404, "User not found");
        return Result.success(cartItemRepository.findByUserId(internalId));
    }

    @PostMapping("/add")
    public Result<Void> add(@RequestParam String userId, @RequestParam Long productId, @RequestParam Integer quantity) {
        Long internalId = getInternalUserId(userId);
        if (internalId == null) return Result.error(404, "User not found");
        
        CartItem item = new CartItem();
        item.setUserId(internalId);
        item.setProductId(productId);
        item.setQuantity(quantity);
        cartItemRepository.save(item);
        return Result.success(null);
    }

    @DeleteMapping("/clear/{userId}")
    @Transactional
    public Result<Void> clear(@PathVariable String userId) {
        Long internalId = getInternalUserId(userId);
        if (internalId == null) return Result.error(404, "User not found");
        
        cartItemRepository.deleteByUserId(internalId);
        return Result.success(null);
    }
}
