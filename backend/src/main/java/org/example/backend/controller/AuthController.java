package org.example.backend.controller;

import org.example.backend.common.Result;
import org.example.backend.model.User;
import org.example.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
public class AuthController {

    @Autowired
    private UserRepository userRepository;

    @GetMapping("/users")
    public Result<List<User>> getAllUsers() {
        return Result.success(userRepository.findAll());
    }

    @PutMapping("/users/{uid}/role")
    public Result<User> updateUserRole(@PathVariable String uid, @RequestParam User.UserRole role) {
        Optional<User> userOpt = userRepository.findByUid(uid);
        if (userOpt.isEmpty()) {
            try {
                userOpt = userRepository.findById(Long.parseLong(uid));
            } catch (NumberFormatException ignored) {}
        }

        if (userOpt.isEmpty()) {
            return Result.error(404, "用户不存在");
        }

        User user = userOpt.get();
        user.setRole(role);
        return Result.success(userRepository.save(user));
    }

    @PostMapping("/register")
    public Result<?> register(@RequestBody Map<String, String> params) {
        String email = params.get("email");
        String password = params.get("password");
        String displayName = params.get("displayName");

        if (userRepository.findByEmail(email).isPresent()) {
            return Result.error(400, "邮箱已被注册");
        }

        User user = new User();
        user.setUid(UUID.randomUUID().toString());
        user.setEmail(email);
        user.setPassword(password); // In a real app, use BCrypt
        user.setDisplayName(displayName);
        user.setRole(User.UserRole.user);
        user.setPhotoUrl("https://api.dicebear.com/7.x/pixel-art/svg?seed=" + email);
        
        userRepository.save(user);

        Map<String, Object> data = new HashMap<>();
        data.put("user", user);
        return Result.success(data);
    }

    @PostMapping("/login")
    public Result<?> login(@RequestBody Map<String, String> params) {
        String email = params.get("email");
        String password = params.get("password");

        Optional<User> userOpt = userRepository.findByEmail(email);
        if (userOpt.isEmpty()) {
            return Result.error(404, "用户不存在");
        }

        User user = userOpt.get();
        if (!user.getPassword().equals(password)) {
            return Result.error(401, "密码错误");
        }

        Map<String, Object> data = new HashMap<>();
        data.put("userInfo", user);
        return Result.success(data);
    }

    @PutMapping("/profile/{uid}")
    public Result<User> updateProfile(@PathVariable String uid, @RequestBody Map<String, String> params) {
        Optional<User> userOpt = userRepository.findByUid(uid);
        if (userOpt.isEmpty()) {
            // Try by ID
            try {
                userOpt = userRepository.findById(Long.parseLong(uid));
            } catch (NumberFormatException ignored) {}
        }

        if (userOpt.isEmpty()) {
            return Result.error(404, "用户不存在");
        }

        User user = userOpt.get();
        if (params.containsKey("displayName")) {
            user.setDisplayName(params.get("displayName"));
        }
        if (params.containsKey("photoUrl")) {
            user.setPhotoUrl(params.get("photoUrl"));
        }
        
        return Result.success(userRepository.save(user));
    }

    @PutMapping("/password/{uid}")
    public Result<Void> updatePassword(@PathVariable String uid, @RequestBody Map<String, String> params) {
        String oldPassword = params.get("oldPassword");
        String newPassword = params.get("newPassword");

        Optional<User> userOpt = userRepository.findByUid(uid);
        if (userOpt.isEmpty()) {
            try {
                userOpt = userRepository.findById(Long.parseLong(uid));
            } catch (NumberFormatException ignored) {}
        }

        if (userOpt.isEmpty()) {
            return Result.error(404, "用户不存在");
        }

        User user = userOpt.get();
        if (!user.getPassword().equals(oldPassword)) {
            return Result.error(401, "旧密码不正确");
        }

        user.setPassword(newPassword);
        userRepository.save(user);
        return Result.success(null);
    }

    @DeleteMapping("/users/{uid}")
    public Result<Void> deleteUser(@PathVariable String uid) {
        Optional<User> userOpt = userRepository.findByUid(uid);
        if (userOpt.isEmpty()) {
            try {
                userOpt = userRepository.findById(Long.parseLong(uid));
            } catch (NumberFormatException ignored) {}
        }

        if (userOpt.isEmpty()) {
            return Result.error(404, "用户不存在");
        }

        User user = userOpt.get();
        
        if (user.getRole() == User.UserRole.admin) {
            return Result.error(400, "不能删除管理员账号");
        }
        
        userRepository.delete(user);
        return Result.success(null);
    }
}
