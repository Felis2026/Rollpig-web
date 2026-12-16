from __future__ import annotations

from enum import StrEnum
from typing import Literal

from pydantic import BaseModel, Field, model_validator


class ContentStatus(StrEnum):
    PENDING = "PENDING"
    PASS = "PASS"
    REVIEW = "REVIEW"
    BLOCK = "BLOCK"
    ERROR = "ERROR"


class ReviewStatus(StrEnum):
    PENDING = "PENDING"
    REVIEWING = "REVIEWING"
    NEEDS_CHANGES = "NEEDS_CHANGES"
    APPROVED = "APPROVED"
    INCLUDED = "INCLUDED"
    REJECTED = "REJECTED"


SubmissionType = Literal["创意", "完整小猪", "EX 差分"]


class ExLevelPayload(BaseModel):
    level: str = Field(pattern=r"^EX[1-5]$")
    imageEnabled: bool
    descriptionEnabled: bool
    analysisEnabled: bool
    image: str | None = None
    description: str | None = Field(default=None, max_length=200)
    analysis: str | None = Field(default=None, max_length=2000)

    @model_validator(mode="after")
    def validate_enabled_fields(self) -> "ExLevelPayload":
        if self.imageEnabled and not self.image:
            raise ValueError("已开启的 EX 图片必须上传。")
        if self.descriptionEnabled and not (self.description or "").strip():
            raise ValueError("已开启的 EX Description 必须填写。")
        if self.analysisEnabled and not (self.analysis or "").strip():
            raise ValueError("已开启的 EX Analysis 必须填写。")
        if not self.imageEnabled and self.image:
            raise ValueError("未开启的 EX 图片不能提交。")
        if not self.descriptionEnabled and (self.description or "").strip():
            raise ValueError("未开启的 EX Description 不能提交。")
        if not self.analysisEnabled and (self.analysis or "").strip():
            raise ValueError("未开启的 EX Analysis 不能提交。")
        if not any((self.imageEnabled, self.descriptionEnabled, self.analysisEnabled)):
            raise ValueError("每个 EX 等级至少需要一项有效内容。")
        return self


class SubmissionCreatePayload(BaseModel):
    type: SubmissionType
    nickname: str = Field(min_length=1, max_length=80)
    contact: str | None = Field(default=None, max_length=300)
    pigName: str | None = Field(default=None, max_length=100)
    description: str | None = Field(default=None, max_length=300)
    analysis: str | None = Field(default=None, max_length=3000)
    visual: str | None = Field(default=None, max_length=1000)
    otherCreators: str | None = Field(default=None, max_length=500)
    isPublic: bool
    showCredit: bool
    creditName: str | None = Field(default=None, max_length=100)
    originalConfirmed: bool
    adaptationConsent: bool
    creativeImages: list[str] = Field(default_factory=list)
    fullImage: str | None = None
    exTarget: str | None = Field(default=None, max_length=100)
    exNote: str | None = Field(default=None, max_length=1000)
    exLevels: list[ExLevelPayload] = Field(default_factory=list)

    @model_validator(mode="after")
    def validate_submission_shape(self) -> "SubmissionCreatePayload":
        if not self.originalConfirmed or not self.adaptationConsent:
            raise ValueError("必须确认原创授权并同意项目适配。")
        if self.type == "EX 差分":
            if not (self.exTarget or "").strip() or not self.exLevels:
                raise ValueError("EX 差分需要对应小猪和至少一个 EX 等级。")
            if self.creativeImages or self.fullImage:
                raise ValueError("EX 差分不能包含完整小猪或创意图片字段。")
            levels = [level.level for level in self.exLevels]
            if len(levels) != len(set(levels)):
                raise ValueError("EX 等级不能重复。")
        elif self.exLevels or self.exTarget or self.exNote:
            raise ValueError("非 EX 投稿不能包含 EX 字段。")
        if len(self.creativeImages) > 5:
            raise ValueError("创意投稿最多上传 5 张参考图。")
        if self.type == "EX 差分":
            return self
        if not (self.pigName or "").strip() or not (self.description or "").strip() or not (self.analysis or "").strip():
            raise ValueError("创意和完整小猪均需填写名称、Description 与 Analysis。")
        if self.type == "完整小猪" and not self.fullImage:
            raise ValueError("完整小猪必须上传一张图片。")
        if self.type == "完整小猪" and self.creativeImages:
            raise ValueError("完整小猪不能包含创意参考图。")
        if self.type == "创意" and self.fullImage:
            raise ValueError("创意投稿不能包含完整小猪图片。")
        return self


class PublicSubmissionDto(BaseModel):
    id: str
    type: SubmissionType
    pigName: str | None = None
    exTarget: str | None = None
    exLevels: list[str]
    description: str
    author: str
    imageUrl: str | None = None
    contentStatus: ContentStatus
    reviewStatus: ReviewStatus
    reviewNote: str | None = None
    submittedAt: str


class CreatedSubmissionDto(BaseModel):
    id: str
    privateCode: str
    isPublic: bool
    contentStatus: ContentStatus
    reviewStatus: ReviewStatus


class PrivateSubmissionDto(PublicSubmissionDto):
    privateCode: str
    contact: str | None = None
    analysis: str
    visual: str | None = None
    otherCreators: str | None = None
    showCredit: bool
    creditName: str | None = None
    originalConfirmed: bool
    adaptationConsent: bool
    exNote: str | None = None
    exLevelsData: list[dict]
