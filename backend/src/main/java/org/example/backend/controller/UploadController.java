package org.example.backend.controller;

import org.example.backend.common.Result;
import org.example.backend.dto.UploadImageRequest;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardOpenOption;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/uploads")
@CrossOrigin(origins = "*")
public class UploadController {

    private static final long MAX_BYTES = 2L * 1024 * 1024; // 2MB

    @PostMapping("/base64")
    public Result<Map<String, String>> uploadBase64Image(@RequestBody UploadImageRequest request) {
        if (request == null || request.getDataUrl() == null || request.getDataUrl().isBlank()) {
            return Result.error(400, "图片数据不能为空");
        }

        String dataUrl = request.getDataUrl();
        if (!dataUrl.startsWith("data:image/")) {
            return Result.error(400, "仅支持图片 DataURL");
        }

        int commaIndex = dataUrl.indexOf(',');
        if (commaIndex <= 0) {
            return Result.error(400, "图片数据格式错误");
        }

        String meta = dataUrl.substring(0, commaIndex);
        String base64Part = dataUrl.substring(commaIndex + 1);
        String extension = getExtensionFromMeta(meta);

        byte[] imageBytes;
        try {
            imageBytes = Base64.getDecoder().decode(base64Part);
        } catch (IllegalArgumentException e) {
            return Result.error(400, "图片解码失败");
        }

        if (imageBytes.length > MAX_BYTES) {
            return Result.error(413, "图片大小超过2MB限制");
        }

        try {
            Path uploadDir = Paths.get("uploads").toAbsolutePath().normalize();
            Files.createDirectories(uploadDir);

            String fileName = UUID.randomUUID() + "." + extension;
            Path target = uploadDir.resolve(fileName);
            Files.write(target, imageBytes, StandardOpenOption.CREATE_NEW);

            Map<String, String> data = new HashMap<>();
            data.put("url", "http://localhost:8080/uploads/" + fileName);
            return Result.success(data);
        } catch (IOException e) {
            return Result.error(500, "图片保存失败");
        }
    }

    private String getExtensionFromMeta(String meta) {
        if (meta.contains(MediaType.IMAGE_PNG_VALUE)) {
            return "png";
        }
        if (meta.contains(MediaType.IMAGE_GIF_VALUE)) {
            return "gif";
        }
        if (meta.contains("image/webp")) {
            return "webp";
        }
        return "jpg";
    }
}
