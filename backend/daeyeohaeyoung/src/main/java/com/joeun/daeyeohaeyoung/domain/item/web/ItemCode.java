package com.joeun.daeyeohaeyoung.domain.item.web;

import com.joeun.daeyeohaeyoung.global.web.StatusCode;

public enum ItemCode implements StatusCode {
    CREATE_ITEM("ITEM-001", "게시글이 업로드되었습니다."),
    DETAIL_ITEM("ITEM-002","게시글 상세정보가 조회되었습니다."),
    UPDATE_ITEM("ITEM-003", "게시글이 수정되었습니다."),
    DELETE_ITEM("ITEM-004", "게시글이 삭제되었습니다."),
    LIST_ITEM("ITEM-005", "게시글 목록이 조회되었습니다."),
    RECOMMEND_ITEM("ITEM-006", "추천 게시글이 조회되었습니다.");


    private final String code;
    private final String message;

    ItemCode(String code, String message) {
        this.code = code;
        this.message = message;
    }

    @Override
    public String getCode() {
        return code;
    }

    @Override
    public String getMessage() {
        return message;
    }
}
