import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from api_common import JsonHandlerBase, handle_sample


class handler(JsonHandlerBase):
    def do_GET(self):
        self.run_json_action(handle_sample)
