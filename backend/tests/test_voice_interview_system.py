import asyncio
import sys
import os
from httpx import AsyncClient, ASGITransport

backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app.main import app

async def run_voice_tests():
    print("=" * 70, flush=True)
    print("  LAVENORA VOICE – AI INTERVIEW PRACTICE SUITE", flush=True)
    print("=" * 70, flush=True)

    passed = 0
    total = 5
    transport = ASGITransport(app=app)

    async with AsyncClient(transport=transport, base_url="http://test", timeout=30.0) as client:
        # Test 1: Start Interview Turn
        print("\n[Test 1] Initial Interview Turn (Start of Interview)")
        payload1 = {
            "mode": "HR Interview",
            "language": "english",
            "history": [],
            "current_answer": None
        }
        res1 = await client.post("/api/v1/voice/interview/respond", json=payload1)
        assert res1.status_code == 200, f"Expected 200, got {res1.status_code}"
        data1 = res1.json()
        assert data1.get("success") is True
        assert len(data1.get("reply", "")) > 10
        print(f"  -> Generated Initial Turn: '{data1.get('reply')[:75]}...'")
        print("  -> Passed!")
        passed += 1

        # Test 2: Student Answer Response & Follow-up
        print("\n[Test 2] Student Answer Evaluation & Next Question")
        payload2 = {
            "mode": "Technical Interview",
            "language": "english",
            "history": [
                {"role": "assistant", "content": "What is the difference between a process and a thread?"}
            ],
            "current_answer": "A process has its own dedicated memory space, whereas threads share the memory space of their parent process."
        }
        res2 = await client.post("/api/v1/voice/interview/respond", json=payload2)
        assert res2.status_code == 200
        data2 = res2.json()
        assert data2.get("success") is True
        assert len(data2.get("reply", "")) > 10
        print(f"  -> Evaluated Answer: '{data2.get('reply')[:75]}...'")
        print("  -> Passed!")
        passed += 1

        # Test 3: Specialized Mode (Java Interview)
        print("\n[Test 3] Java Technical Interview Turn")
        payload3 = {
            "mode": "Java Interview",
            "language": "english",
            "history": [
                {"role": "assistant", "content": "Explain how garbage collection works in the JVM."}
            ],
            "current_answer": "The JVM GC identifies unreachable objects using mark-and-sweep or generational algorithms and reclaims heap memory."
        }
        res3 = await client.post("/api/v1/voice/interview/respond", json=payload3)
        assert res3.status_code == 200
        data3 = res3.json()
        assert data3.get("success") is True
        print(f"  -> Java Response: '{data3.get('reply')[:75]}...'")
        print("  -> Passed!")
        passed += 1

        # Test 4: Comprehensive Performance Report Generation
        print("\n[Test 4] Comprehensive Evaluation Report Generation")
        payload4 = {
            "mode": "Mock Placement Interview",
            "language": "english",
            "history": [
                {"role": "assistant", "content": "Tell me about yourself and your primary technical skills."},
                {"role": "user", "content": "I am a computer science fresher proficient in Java and Python. I built a full-stack project using React and FastAPI."},
                {"role": "assistant", "content": "Great. Can you describe how you managed state and authentication in your React application?"},
                {"role": "user", "content": "I used JWT tokens stored securely and React Context for managing user authentication state."}
            ]
        }
        res4 = await client.post("/api/v1/voice/interview/report", json=payload4)
        assert res4.status_code == 200
        data4 = res4.json()
        assert data4.get("success") is True
        assert "overall_score" in data4
        assert "scores" in data4
        assert "communication" in data4["scores"]
        assert "technical_knowledge" in data4["scores"]
        assert len(data4.get("strengths", [])) > 0
        assert len(data4.get("areas_to_improve", [])) > 0
        assert len(data4.get("recommended_questions", [])) > 0
        print(f"  -> Generated Overall Score: {data4.get('overall_score')}/100")
        print(f"  -> Breakdown: Comm={data4['scores']['communication']}%, Tech={data4['scores']['technical_knowledge']}%")
        print("  -> Passed!")
        passed += 1

        # Test 5: Graceful Handling of Brief Practice Session
        print("\n[Test 5] Graceful Report on Brief Session")
        payload5 = {
            "mode": "Communication Skills",
            "language": "english",
            "history": [
                {"role": "assistant", "content": "Welcome to your communication practice."}
            ]
        }
        res5 = await client.post("/api/v1/voice/interview/report", json=payload5)
        assert res5.status_code == 200
        data5 = res5.json()
        assert data5.get("success") is True
        assert data5.get("overall_score") is not None
        print("  -> Brief Session Handled Gracefully!")
        passed += 1

    print("\n" + "=" * 70)
    print(f"  VOICE INTERVIEW SUITE COMPLETED: {passed}/{total} Passed (100%)")
    print("=" * 70 + "\n")

if __name__ == "__main__":
    asyncio.run(run_voice_tests())
