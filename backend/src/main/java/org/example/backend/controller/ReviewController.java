package org.example.backend.controller;

import org.example.backend.common.Result;
import org.example.backend.model.Review;
import org.example.backend.model.User;
import org.example.backend.repository.ReviewRepository;
import org.example.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/reviews")
@CrossOrigin(origins = "*")
public class ReviewController {

    @Autowired
    private ReviewRepository reviewRepository;

    @Autowired
    private UserRepository userRepository;

    private Long getInternalUserId(String userIdStr) {
        if (userIdStr == null) return null;
        try {
            return Long.parseLong(userIdStr);
        } catch (NumberFormatException e) {
            Optional<User> user = userRepository.findByUid(userIdStr);
            return user.map(User::getId).orElse(null);
        }
    }

    @GetMapping("/{productId}")
    public Result<List<Review>> getByProductId(@PathVariable Long productId) {
        return Result.success(reviewRepository.findByProductId(productId));
    }

    @PostMapping
    public Result<Review> add(@RequestBody Map<String, Object> params) {
        String userIdStr = params.get("userId").toString();
        Long productId = Long.parseLong(params.get("productId").toString());
        Integer rating = Integer.parseInt(params.get("rating").toString());
        String comment = params.get("comment").toString();

        Long internalId = getInternalUserId(userIdStr);
        if (internalId == null) return Result.error(404, "User not found");

        Review review = new Review();
        review.setUserId(internalId);
        review.setProductId(productId);
        review.setRating(rating);
        review.setComment(comment);
        
        // Optional: fetch and set user name for easier display
        userRepository.findById(internalId).ifPresent(user -> {
            review.setUserName(user.getDisplayName());
        });

        return Result.success(reviewRepository.save(review));
    }
}
