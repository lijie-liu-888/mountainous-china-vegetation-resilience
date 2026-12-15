
/***************************************************************
 * 中国山区 MODIS 月度原始植被指数数据提取
 *
 * 数据产品：MODIS/061/MOD13A3
 * 时间范围：2000年2月—2023年12月
 * 月份数量：287个月
 * 原始空间分辨率：1 km
 *
 * 导出波段：
 *   1. NDVI
 *   2. DetailedQA
 *
 * 数据类型：Int32
 * NoData：-9999
 * 投影：MODIS Sinusoidal
 * 文件格式：GeoTIFF
 * 导出方式：每个月一个独立文件
 ***************************************************************/


// =============================================================
// 1. 研究区
// =============================================================

// GEE左侧Imports中的研究区名称为table
var studyArea = table.geometry();

Map.centerObject(studyArea, 5);

Map.addLayer(
  studyArea,
  {color: 'red'},
  'China Mountain Study Area'
);


// =============================================================
// 2. MODIS数据集
// =============================================================

var dataset = ee.ImageCollection('MODIS/061/MOD13A3');

print('MODIS数据集：', dataset);


// =============================================================
// 3. 设置下载时间范围
// =============================================================

var startYear = 2000;
var endYear = 2023;

var totalMonths = 0;


// =============================================================
// 4. 按月份循环导出
// =============================================================

for (var year = startYear; year <= endYear; year++) {

  // 2000年从2月开始，其余年份从1月开始
  var firstMonth = (year === 2000) ? 2 : 1;

  for (var month = firstMonth; month <= 12; month++) {

    // 月份补零
    var monthText = (month < 10)
      ? '0' + month
      : String(month);

    // 文件日期标识
    var dateText = year + '_' + monthText;

    // 月初和下一个月月初
    var startDate = ee.Date.fromYMD(year, month, 1);
    var endDate = startDate.advance(1, 'month');


    // ---------------------------------------------------------
    // 4.1 提取对应月份的MODIS影像
    // ---------------------------------------------------------

    var monthlyCollection = dataset
      .filterDate(startDate, endDate)
      .filterBounds(studyArea)
      .select(['NDVI', 'DetailedQA']);


    // ---------------------------------------------------------
    // 4.2 获取月度影像
    // ---------------------------------------------------------

    var monthlyImage = ee.Image(
      monthlyCollection.first()
    );


    // ---------------------------------------------------------
    // 4.3 提取NDVI
    // ---------------------------------------------------------

    var ndvi = monthlyImage
      .select('NDVI')
      .rename('NDVI_' + dateText);


    // ---------------------------------------------------------
    // 4.4 提取DetailedQA
    // ---------------------------------------------------------

    var qa = monthlyImage
      .select('DetailedQA')
      .rename('QA_' + dateText);


    // ---------------------------------------------------------
    // 4.5 合并两个波段并统一数据类型
    // ---------------------------------------------------------

    var combined = ee.Image.cat([
      ndvi,
      qa
    ]).toInt32();


    // ---------------------------------------------------------
    // 4.6 研究区裁剪与NoData处理
    // ---------------------------------------------------------

    var exportImage = combined
      .clip(studyArea)
      .unmask({
        value: -9999,
        sameFootprint: false
      });


    // ---------------------------------------------------------
    // 4.7 创建月度导出任务
    // ---------------------------------------------------------

    Export.image.toDrive({

      image: exportImage,

      description: 'MOD13A3_' + dateText,

      folder: 'MOD13A3_China_Mountain',

      fileNamePrefix: 'MOD13A3_NDVI_QA_' + dateText,

      region: studyArea.bounds(),

      crs: 'SR-ORG:6974',

      scale: 1000,

      maxPixels: 1e13,

      fileFormat: 'GeoTIFF',

      formatOptions: {
        noData: -9999
      }

    });

    totalMonths++;

  }

}


// =============================================================
// 5. 输出任务信息
// =============================================================

print('====================================');

print('月度导出任务创建完成');

print('开始时间：2000年2月');

print('结束时间：2023年12月');

print('预计导出月份：287个月');

print('实际创建任务数量：', totalMonths);

print('Google Drive文件夹：MOD13A3_China_Mountain');

print('每个月包含NDVI和DetailedQA两个波段');

print('NoData：-9999');

print('====================================');

