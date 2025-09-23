package com.joeun.daeyeohaeyoung.domain.rental.dto;

import java.util.List;

/** 대여자 응답: 대여중 / 대여끝 두 섹션 */
public record RenterRentalResponse(
        List<ItemWithRentalDatesDto> ongoing,  // 대여중(ACTIVE)
        List<ItemWithRentalDatesDto> ended     // 반납/취소/만료
) {}
