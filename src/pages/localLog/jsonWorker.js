// JSON解析和搜索的Web Worker
export default `self.onmessage = function(e) {
  try {
    if (e.data.type === 'parse') {
      const jsonData = JSON.parse(e.data.payload);
      const result = Array.isArray(jsonData) ? jsonData : [jsonData];
      result.reverse()
      self.postMessage({
        type: 'parsed',
        payload: result
      });
    } else if(e.data.type === 'advancedSearch') {
      try {

        const { data, query } = e.data.payload;
        let result = [...data];
        
        // 2. 日期范围过滤
        const {start, end,logType,infoText} = query;
        // if (start || end) {
        //   result = result.filter(item => {
        //     const itemTime = new Date(item.time);
        //     return itemTime >= new Date(start) && itemTime <= new Date(end);
        //   });
        // }

        // 3. 日志类型过滤
        result = result.filter(item => {
          let match = true;
          if (start){
            match = match && (new Date(item.time) >= new Date(start))
          }
          if (end){
            match = match && (new Date(item.time) <= new Date(end))
          }
          console.log(match, item.time, start, end)
          if (logType) {
            match = match && item.logType.includes(logType)
          }
          if (infoText) {
            match = match && (item.loggerInfo.includes(infoText))
          }
          return match
        });
        console.log(123123,result)

        self.postMessage({
          type: 'advancedSearchResult',
          payload: result
        });
      } catch (error) {
        self.postMessage({
          type: 'error',
          message: '搜索处理失败: ' + error.message
        });
      }
    }
  } catch (error) {
    self.postMessage({
      type: 'error',
      message: error.message || 'JSON解析错误'
    });
  }
}`;
