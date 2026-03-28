package org.example.backend.controller;

import org.example.backend.common.Result;
import org.example.backend.model.Category;
import org.example.backend.repository.CategoryRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/categories")
@CrossOrigin(origins = "*")
public class CategoryController {

    @Autowired
    private CategoryRepository categoryRepository;

    @GetMapping
    public Result<List<Category>> getAll() {
        return Result.success(categoryRepository.findAll());
    }

    @PostMapping
    public Result<Category> add(@RequestBody Category category) {
        return Result.success(categoryRepository.save(category));
    }

    @PutMapping("/{id}")
    public Result<Category> update(@PathVariable Long id, @RequestBody Category category) {
        category.setId(id);
        return Result.success(categoryRepository.save(category));
    }

    @DeleteMapping("/{id}")
    public Result<Void> delete(@PathVariable Long id) {
        categoryRepository.deleteById(id);
        return Result.success(null);
    }
}
