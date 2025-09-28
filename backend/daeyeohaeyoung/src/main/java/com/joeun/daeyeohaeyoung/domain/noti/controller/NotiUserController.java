package com.joeun.daeyeohaeyoung.domain.noti.controller;

import com.joeun.daeyeohaeyoung.domain.noti.api.NotiUserApi;
import com.joeun.daeyeohaeyoung.domain.noti.dto.NotiUserDisableRequest;
import com.joeun.daeyeohaeyoung.domain.noti.dto.NotiUserRequest;
import com.joeun.daeyeohaeyoung.domain.noti.service.NotiUserService;
import com.joeun.daeyeohaeyoung.global.security.CustomUserDetails;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/notification/users")
@Validated
public class NotiUserController implements NotiUserApi {

    private final NotiUserService notiUserService;

    @PostMapping
    public ResponseEntity<Void> createNotiUser(@AuthenticationPrincipal CustomUserDetails userDetails
            , NotiUserRequest request) {
        notiUserService.createNotiUser(userDetails.getId(), request);
        return ResponseEntity.ok().build();
    }

    @PatchMapping("/disable")
    public ResponseEntity<Void> disableNotiUser(@AuthenticationPrincipal CustomUserDetails userDetails, NotiUserDisableRequest request) {
        notiUserService.disableNotiUser(userDetails.getId(), request);
        return ResponseEntity.ok().build();
    }
}