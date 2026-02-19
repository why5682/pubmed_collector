import streamlit as st
import requests
import json
import os

# 페이지 설정
st.set_page_config(page_title="PubMed Auto Ingest Control", page_icon="🔬", layout="centered")

st.title("🔬 PubMed 자동 분석 수집기")
st.markdown("""
이 대시보드는 n8n 워크플로우를 원격으로 제어하여, 특정 키워드의 논문들을 자동으로 수집하고 AI 분석을 수행합니다.
""")

# 설정 섹션
with st.sidebar:
    st.header("⚙️ 설정")
    webhook_url = st.text_input(
        "n8n Webhook URL", 
        value="http://localhost:5678/webhook/pubmed-auto-search",
        help="n8n의 Webhook Trigger 노드에 표시된 Production URL을 입력하세요."
    )
    st.info("💡 팁: 로컬 사용시 포트 5678을 확인하세요.")

# 메인 입력 섹션
st.divider()
keyword = st.text_input("🔍 검색 키워드", placeholder="예: Target Trial Emulation, COVID-19 results...", help="PubMed에서 검색할 키워드를 입력하세요.")

if st.button("🚀 분석 및 수집 시작", use_container_width=True):
    if not keyword:
        st.warning("키워드를 입력해 주세요!")
    else:
        with st.spinner(f"'{keyword}' 분석 요청 중..."):
            try:
                # n8n Webhook으로 POST 요청 전송
                payload = {"keyword": keyword}
                response = requests.post(webhook_url, json=payload, timeout=5)
                
                if response.status_code == 200:
                    st.success("✅ 요청 성공! n8n에서 분석이 시작되었습니다.")
                    st.json(response.json())
                else:
                    st.error(f"❌ 요청 실패 (상태 코드: {response.status_code})")
                    st.write(response.text)
                    
            except requests.exceptions.Timeout:
                st.warning("⚠️ 요청은 전송되었으나 n8n 응답이 지연되고 있습니다. n8n 워크플로우 실행 목록을 확인해 보세요.")
            except Exception as e:
                st.error(f"🚨 에러 발생: {str(e)}")

st.divider()
st.markdown("### 📋 사용 방법")
st.markdown("""
1. n8n에서 **`PubMed Auto Ingest V5.10`** 워크플로우를 임포트하고 활성화(Activate)합니다.
2. 위 설정 창에 n8n의 **Production Webhook URL**을 입력합니다.
3. 수집하고 싶은 **키워드**를 넣고 버튼을 누릅니다.
4. 분석 결과는 자동으로 PostgreSQL 데이터베이스에 저장됩니다.
""")
