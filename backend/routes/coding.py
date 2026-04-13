from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from services.code_runner import run_code

coding_bp = Blueprint("coding", __name__)


@coding_bp.route("/run", methods=["POST"])
@jwt_required()
def run():
    data = request.get_json() or {}
    code = data.get("code", "")
    language = data.get("language", "python")
    test_input = data.get("input", "")

    if not code.strip():
        return jsonify({"error": "No code provided"}), 400

    result = run_code(code=code, language=language, test_input=test_input)
    return jsonify(result), 200


@coding_bp.route("/problems", methods=["GET"])
@jwt_required()
def get_problems():
    """Return sample coding problems."""
    problems = [
        {
            "id": 1,
            "title": "Two Sum",
            "difficulty": "easy",
            "description": "Given an array of integers `nums` and an integer `target`, return indices of the two numbers such that they add up to target.",
            "examples": [
                {"input": "nums = [2,7,11,15], target = 9", "output": "[0,1]"},
                {"input": "nums = [3,2,4], target = 6", "output": "[1,2]"},
            ],
            "starter_code": {
                "python": "def two_sum(nums, target):\n    # Your code here\n    pass\n\n# Test\nprint(two_sum([2,7,11,15], 9))",
                "javascript": "function twoSum(nums, target) {\n    // Your code here\n}\n\n// Test\nconsole.log(twoSum([2,7,11,15], 9));"
            },
            "test_cases": [
                {"input": "", "expected": "[0, 1]"},
            ]
        },
        {
            "id": 2,
            "title": "Reverse a String",
            "difficulty": "easy",
            "description": "Write a function that reverses a string.",
            "examples": [
                {"input": "s = 'hello'", "output": "'olleh'"},
            ],
            "starter_code": {
                "python": "def reverse_string(s):\n    # Your code here\n    pass\n\nprint(reverse_string('hello'))",
                "javascript": "function reverseString(s) {\n    // Your code here\n}\n\nconsole.log(reverseString('hello'));"
            },
            "test_cases": [
                {"input": "", "expected": "olleh"},
            ]
        },
        {
            "id": 3,
            "title": "Fibonacci Sequence",
            "difficulty": "medium",
            "description": "Return the nth Fibonacci number. Optimize for efficiency.",
            "examples": [
                {"input": "n = 10", "output": "55"},
            ],
            "starter_code": {
                "python": "def fibonacci(n):\n    # Your code here\n    pass\n\nprint(fibonacci(10))",
                "javascript": "function fibonacci(n) {\n    // Your code here\n}\n\nconsole.log(fibonacci(10));"
            },
            "test_cases": [
                {"input": "", "expected": "55"},
            ]
        },
        {
            "id": 4,
            "title": "Valid Parentheses",
            "difficulty": "medium",
            "description": "Given a string containing just the characters '(', ')', '{', '}', '[' and ']', determine if the input string is valid.",
            "examples": [
                {"input": "s = '()[]{}'", "output": "True"},
                {"input": "s = '(]'", "output": "False"},
            ],
            "starter_code": {
                "python": "def is_valid(s):\n    # Your code here\n    pass\n\nprint(is_valid('()[]{}'))\nprint(is_valid('(]'))",
                "javascript": "function isValid(s) {\n    // Your code here\n}\n\nconsole.log(isValid('()[]{}'));\nconsole.log(isValid('(]'));"
            },
            "test_cases": []
        },
        {
            "id": 5,
            "title": "Binary Search",
            "difficulty": "medium",
            "description": "Implement binary search on a sorted array. Return the index of target, or -1 if not found.",
            "examples": [
                {"input": "nums = [-1,0,3,5,9,12], target = 9", "output": "4"},
            ],
            "starter_code": {
                "python": "def binary_search(nums, target):\n    # Your code here\n    pass\n\nprint(binary_search([-1,0,3,5,9,12], 9))",
                "javascript": "function binarySearch(nums, target) {\n    // Your code here\n}\n\nconsole.log(binarySearch([-1,0,3,5,9,12], 9));"
            },
            "test_cases": []
        },
        {
            "id": 6,
            "title": "LRU Cache",
            "difficulty": "hard",
            "description": "Design and implement an LRU (Least Recently Used) cache with get and put operations, both in O(1) time.",
            "examples": [
                {"input": "capacity = 2", "output": "Cache works with get/put in O(1)"},
            ],
            "starter_code": {
                "python": "class LRUCache:\n    def __init__(self, capacity):\n        pass\n\n    def get(self, key):\n        pass\n\n    def put(self, key, value):\n        pass\n\n# Test\ncache = LRUCache(2)\ncache.put(1, 1)\ncache.put(2, 2)\nprint(cache.get(1))  # 1\ncache.put(3, 3)      # evicts key 2\nprint(cache.get(2))  # -1",
                "javascript": "class LRUCache {\n    constructor(capacity) {}\n    get(key) {}\n    put(key, value) {}\n}\n\nconst cache = new LRUCache(2);\ncache.put(1, 1);\ncache.put(2, 2);\nconsole.log(cache.get(1));\ncache.put(3, 3);\nconsole.log(cache.get(2));"
            },
            "test_cases": []
        },
    ]
    return jsonify({"problems": problems}), 200
