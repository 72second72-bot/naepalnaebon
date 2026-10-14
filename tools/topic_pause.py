# -*- coding: utf-8 -*-
"""잠시 쉬는 주제 (2026-10-14 운영자 요청): 올해 말까지 이별·재회 주제는 자동 게시에서 뺌.
공감 밈 릴스(build_meme_reel.pick)·순위 릴스(build_reel.theme_of)가 이 파일로 거름. 날짜가 지나면 저절로 다시 나옴"""
import json
from datetime import date
PAUSE_UNTIL=date(2027,1,1)
WORDS=("재회","헤어진","헤어지고","헤어져","이별","전 애인","전애인","전남친","전여친")
def ok(item,d0):
    """이 글을 d0 날짜에 올려도 되는지"""
    if d0>=PAUSE_UNTIL: return True
    s=json.dumps(item,ensure_ascii=False)
    return not any(w in s for w in WORDS)
def keep(lst,d0):
    out=[x for x in lst if ok(x,d0)]
    return out or lst
