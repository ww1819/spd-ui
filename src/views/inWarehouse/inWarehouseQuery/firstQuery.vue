<template>
  <div class="app-container list-page first-inventory-page">
    <div class="form-fields-container list-query-panel" v-show="showSearch">
      <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" class="query-form">
        <div class="ctk-query-top-fields">
          <div class="more-search-dynamic-field more-search-field--text">
            <el-input
              v-model="queryParams.supplierKeyword"
              placeholder="供应商"
              clearable
              class="more-search-input more-search-input--dynamic"
              @keyup.enter.native="handleQuery"
            />
          </div>
          <div
            v-for="t in moreSearchTypes"
            :key="t"
            class="more-search-dynamic-field"
            :class="t === 'warehouse' ? 'more-search-field--select' : 'more-search-field--text'"
          >
            <template v-if="t === 'warehouse'">
              <div class="query-select-wrapper more-search-select-wrap">
                <SelectWarehouse
                  v-model="queryParams.warehouseIds"
                  :multiple="true"
                  excludeWarehouseType="高值"
                  placeholder="仓库"
                />
              </div>
            </template>
            <el-input
              v-else
              v-model="moreSearchKeywords[t]"
              :placeholder="moreSearchPlaceholderFor(t)"
              clearable
              class="more-search-input more-search-input--dynamic"
              @keyup.enter.native="handleQuery"
            />
          </div>
        </div>
        <!-- 仅用于读写「更多检索」本地默认，界面不展示 -->
        <more-search-bar
          ref="moreSearchBar"
          class="ctk-more-search-bar--hidden"
          v-model="moreSearchTypes"
          :options="moreSearchOptions"
          :storage-key="moreSearchStorageKey"
          :default-types="builtInMoreSearchDefaults"
          :auto-load="false"
          :show-picker="false"
          :show-save="false"
          :show-search-actions="false"
          @change="onMoreSearchTypesChange"
        />

        <el-row :gutter="16" class="query-row-second">
          <el-col :span="24" class="query-row-second-inner">
            <el-form-item label="日期" class="query-item-inline query-item-date-range">
              <el-date-picker
                v-model="queryParams.beginDate"
                type="date"
                value-format="yyyy-MM-dd"
                placeholder="起始日期"
                clearable
                class="query-date-picker query-date-start"
              />
              <span class="query-date-sep">至</span>
              <el-date-picker
                v-model="queryParams.endDate"
                type="date"
                value-format="yyyy-MM-dd"
                placeholder="截止日期"
                clearable
                class="query-date-picker query-date-end"
              />
            </el-form-item>
            <el-form-item prop="billType" class="query-item-inline">
              <el-select v-model="queryParams.billType" placeholder="单据类型"
                         clearable class="more-search-short-select">
                <el-option v-for="dict in dict.type.in_warehouse_bill_type"
                           :key="dict.value"
                           :label="dict.label"
                           :value="dict.value"
                />
              </el-select>
            </el-form-item>
            <el-form-item prop="isBilling" class="query-item-inline">
              <el-select v-model="queryParams.isBilling" placeholder="计费"
                         clearable class="more-search-short-select">
                <el-option label="是" value="1" />
                <el-option label="否" value="0" />
              </el-select>
            </el-form-item>
            <el-form-item prop="isGz" class="query-item-inline">
              <el-select v-model="queryParams.isGz" placeholder="高值" clearable class="more-search-short-select">
                <el-option label="是" value="1" />
                <el-option label="否" value="2" />
              </el-select>
            </el-form-item>
            <el-form-item prop="financeCategoryIds" class="query-item-inline">
              <div class="query-select-wrapper more-search-select-wrap">
                <SelectFinanceCategoryLow v-model="queryParams.financeCategoryIds" :multiple="true" placeholder="财务分类多选" />
              </div>
            </el-form-item>
            <el-form-item prop="warehouseCategoryIds" class="query-item-inline">
              <div class="query-select-wrapper more-search-select-wrap">
                <SelectWarehouseCategoryLow v-model="queryParams.warehouseCategoryIds" :multiple="true" placeholder="库房分类多选" />
              </div>
            </el-form-item>
            <div class="ctk-query-actions query-actions">
              <el-button type="primary" size="small" icon="el-icon-search" class="spd-btn spd-btn--primary" @click="handleQuery">搜索</el-button>
              <el-button size="small" icon="el-icon-refresh" class="spd-btn spd-btn--secondary" @click="resetQuery">重置</el-button>
            </div>
          </el-col>
        </el-row>
      </el-form>
    </div>

    <el-row :gutter="0" class="list-toolbar ctk-list-toolbar">
      <div class="list-toolbar-left">
        <el-button
          type="warning"
          size="small"
          icon="el-icon-download"
          class="spd-btn"
          @click="handleExport"
        >导出</el-button>
      </div>
      <div class="list-toolbar-right">
        <div
          class="toolbar-more-search"
          @mouseenter="onToolbarMoreEnter"
          @mouseleave="onToolbarMoreLeave"
        >
          <span class="more-search-label">更多检索</span>
          <el-select
            ref="toolbarMoreSelect"
            v-model="moreSearchTypes"
            multiple
            collapse-tags
            filterable
            size="small"
            :popper-append-to-body="false"
            placeholder="选择检索条件（可多选）"
            class="more-search-type"
            @change="onMoreSearchTypesChange"
            @visible-change="onToolbarMoreVisibleChange"
          >
            <el-option
              v-for="opt in moreSearchOptions"
              :key="opt.value"
              :label="opt.label"
              :value="opt.value"
            />
          </el-select>
        </div>
        <el-button
          type="success"
          size="small"
          icon="el-icon-check"
          class="spd-btn more-search-save-btn"
          @click="saveMoreSearchDefaults"
        >保存查询条件</el-button>
        <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
        <el-tooltip class="item" effect="dark" content="显隐列" placement="top">
          <el-button size="small" circle icon="el-icon-menu" @click="openColumnDialog" />
        </el-tooltip>
      </div>
    </el-row>

    <table-column-setting-dialog
      :visible.sync="columnDialogVisible"
      :ordered-columns="orderedColumns"
      :visible-count="visibleColumnList.length"
      :total-count="columns.length"
      :active-key="columnActiveKey"
      :can-move-up="canMoveColumnUp"
      :can-move-down="canMoveColumnDown"
      @select-row="selectColumnRow"
      @move="moveColumn"
      @set-visible="setColumnVisible"
      @set-sortable="setColumnSortable"
      @set-width="setColumnWidth"
      @set-align="setColumnAlign"
      @save="saveColumnConfig"
      @init="initColumnConfig"
    />

    <div class="table-container" ref="tablePanel">
      <el-table
        ref="rthDetailTable"
        class="rth-detail-main-table"
        :key="'rth-detail-table-' + tableColumnEpoch"
        v-loading="loading"
        :data="displayData"
        :row-key="getDetailRowKey"
        :row-class-name="rthDetailRowClassName"
        @selection-change="handleSelectionChange"
        @row-dblclick="handleDetailRowDblclick"
        @header-dragend="onDetailHeaderDragend"
        :height="tableHeight"
        border
        stripe
        style="width: 100%"
      >
      <el-table-column type="selection" width="55" align="center" header-align="center" class-name="rth-select-col col-serial-center" />
      <el-table-column label="序号" width="55" align="center" header-align="center" class-name="col-serial-center" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <span class="col-serial-center-text">{{ (queryParams.pageNum - 1) * queryParams.pageSize + scope.$index + 1 }}</span>
        </template>
      </el-table-column>
      <template v-for="item in tableColumnItems">
        <el-table-column
          v-if="Number(item.col.key) === 0"
          :key="'tc-' + tableColumnEpoch + '-0'"
          label="产品编码"
          prop="materialCode"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :sort-method="sortByMaterialCode"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 1"
          :key="'tc-' + tableColumnEpoch + '-1'"
          label="产品名称"
          prop="materialName"
          label-class-name="list-th-accent"
          header-cell-class-name="list-th-accent"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :sort-method="sortByMaterialName"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 2"
          :key="'tc-' + tableColumnEpoch + '-2'"
          label="仓库"
          prop="warehouseName"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :sort-method="sortByWarehouse"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 3"
          :key="'tc-' + tableColumnEpoch + '-3'"
          label="供应商"
          prop="supplierName"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :sort-method="sortBySupplier"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 4"
          :key="'tc-' + tableColumnEpoch + '-4'"
          label="业务单号"
          prop="billNo"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :sort-method="sortByBillNo"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 5"
          :key="'tc-' + tableColumnEpoch + '-5'"
          label="业务日期"
          prop="billDate"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ parseTime(scope.row.billDate, '{y}-{m}-{d}') }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 6"
          :key="'tc-' + tableColumnEpoch + '-6'"
          label="型号"
          prop="materialModel"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :sort-method="sortByModel"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 7"
          :key="'tc-' + tableColumnEpoch + '-7'"
          label="规格"
          prop="materialSpeci"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :sort-method="sortBySpeci"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 8"
          :key="'tc-' + tableColumnEpoch + '-8'"
          label="单位"
          prop="unitName"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :sort-method="sortByUnitName"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 9"
          :key="'tc-' + tableColumnEpoch + '-9'"
          label="生产厂家"
          prop="factoryName"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 10"
          :key="'tc-' + tableColumnEpoch + '-10'"
          label="价格"
          prop="unitPrice"
          class-name="col-in-sum-price"
          label-class-name="list-th-accent"
          header-cell-class-name="list-th-accent"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :sort-method="sortByUnitPrice"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span v-if="scope.row.unitPrice">{{ scope.row.unitPrice | formatPrice }}</span>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 11"
          :key="'tc-' + tableColumnEpoch + '-11'"
          label="数量"
          prop="materialQty"
          class-name="col-in-sum-qty"
          label-class-name="list-th-accent"
          header-cell-class-name="list-th-accent"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            {{ scope.row.materialQty }}
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 12"
          :key="'tc-' + tableColumnEpoch + '-12'"
          label="金额"
          prop="materialAmt"
          label-class-name="list-th-accent"
          header-cell-class-name="list-th-accent"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span v-if="scope.row.materialAmt">{{ scope.row.materialAmt | formatCurrency}}</span>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 13"
          :key="'tc-' + tableColumnEpoch + '-13'"
          label="批次"
          prop="batchNo"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 14"
          :key="'tc-' + tableColumnEpoch + '-14'"
          label="批号"
          prop="batchNumber"
          label-class-name="list-th-accent"
          header-cell-class-name="list-th-accent"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 15"
          :key="'tc-' + tableColumnEpoch + '-15'"
          label="生产日期"
          prop="beginDate"
          label-class-name="list-th-accent"
          header-cell-class-name="list-th-accent"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ parseTime(scope.row.beginDate, '{y}-{m}-{d}') }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 16"
          :key="'tc-' + tableColumnEpoch + '-16'"
          label="有效期"
          prop="endDate"
          label-class-name="list-th-accent"
          header-cell-class-name="list-th-accent"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ parseTime(scope.row.endDate, '{y}-{m}-{d}') }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 17"
          :key="'tc-' + tableColumnEpoch + '-17'"
          label="注册证号"
          prop="material.registerNo"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 18"
          :key="'tc-' + tableColumnEpoch + '-18'"
          label="包装规格"
          prop="material.packageSpeci"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 19"
          :key="'tc-' + tableColumnEpoch + '-19'"
          label="库房分类"
          prop="material.fdWarehouseCategory.warehouseCategoryName"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 20"
          :key="'tc-' + tableColumnEpoch + '-20'"
          label="财务分类"
          prop="material.fdFinanceCategory.financeCategoryName"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 21"
          :key="'tc-' + tableColumnEpoch + '-21'"
          label="储存方式"
          prop="material.isWay"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <dict-tag :options="dict.type.way_status" :value="scope.row.material.isWay"/>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 22"
          :key="'tc-' + tableColumnEpoch + '-22'"
          label="计费"
          class-name="col-yn-center"
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span v-if="formatBillingYesNo(scope.row) === '--'">--</span>
            <span
              v-else
              class="material-yn-btn"
              :class="isBillingYes(scope.row) ? 'material-yn-btn--yes' : 'material-yn-btn--no'"
            >{{ formatBillingYesNo(scope.row) }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 23"
          :key="'tc-' + tableColumnEpoch + '-23'"
          label="备注"
          prop="remark"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ scope.row.remark || (scope.row.material && scope.row.material.remark) || '--' }}</span>
          </template>
        </el-table-column>
      </template>
      </el-table>
    </div>

    <div class="pagination-wrapper">
      <div class="pagination-summary">
        <span class="summary-label">合计：</span>总数量: <span class="summary-num">{{ totalInfo.totalQty != null ? totalInfo.totalQty : 0 }}</span>，总金额: <span class="summary-amt">{{ (totalInfo.totalAmt != null ? totalInfo.totalAmt : 0) | formatCurrency }}</span>，当前页数量: <span class="summary-num">{{ pageTotalQty }}</span>，当前页金额: <span class="summary-amt">{{ pageTotalAmtFormatted }}</span>
      </div>
      <div class="pagination-container">
        <el-pagination
          background
          :current-page="queryParams.pageNum"
          :page-size="queryParams.pageSize"
          :page-sizes="[10, 20, 30, 50]"
          :total="total"
          :pager-count="11"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </div>
  </div>
</template>

<script>
import { listRTHWarehouse} from "@/api/warehouse/warehouse";
import { exportRTHWarehouseDetailStyledXlsx } from "@/utils/departmentOutSummaryExport";
import { saveUserUiConfig } from "@/api/system/userUiConfig";
import SelectWarehouse from '@/components/SelectModel/SelectWarehouse';
import SelectFinanceCategoryLow from '@/components/SelectModel/SelectFinanceCategoryLow';
import SelectWarehouseCategoryLow from '@/components/SelectModel/SelectWarehouseCategoryLow';
import RightToolbar from "@/components/RightToolbar";
import TableColumnSettingDialog from "@/components/TableColumnSettingDialog";
import { createTableColumnSettingsMixin } from "@/mixins/tableColumnSettings";

function createDefaultFirstQueryColumns() {
  return [
    { key: 0, label: "产品编码", visible: true, width: 145, align: "center", sortable: true },
    { key: 1, label: "产品名称", visible: true, width: 185, align: "center", sortable: true },
    { key: 2, label: "仓库", visible: true, width: 130, align: "center", sortable: true },
    { key: 3, label: "供应商", visible: true, width: 200, align: "center", sortable: true },
    { key: 4, label: "业务单号", visible: true, width: 200, align: "center", sortable: true },
    { key: 5, label: "业务日期", visible: true, width: 180, align: "center", sortable: false },
    // 规格在型号前（与出/退库明细一致）
    { key: 7, label: "规格", visible: true, width: 110, align: "center", sortable: true },
    { key: 6, label: "型号", visible: true, width: 100, align: "center", sortable: true },
    { key: 8, label: "单位", visible: true, width: 100, align: "center", sortable: true },
    { key: 9, label: "生产厂家", visible: true, width: 120, align: "center", sortable: false },
    { key: 10, label: "价格", visible: true, width: 130, align: "center", sortable: true },
    { key: 11, label: "数量", visible: true, width: 120, align: "center", sortable: false },
    { key: 12, label: "金额", visible: true, width: 120, align: "center", sortable: false },
    { key: 13, label: "批次", visible: true, width: 220, align: "center", sortable: false },
    { key: 14, label: "批号", visible: true, width: 80, align: "center", sortable: false },
    { key: 15, label: "生产日期", visible: true, width: 180, align: "center", sortable: false },
    { key: 16, label: "有效期", visible: true, width: 180, align: "center", sortable: false },
    { key: 17, label: "注册证号", visible: true, width: 180, align: "center", sortable: false },
    { key: 18, label: "包装规格", visible: true, width: 180, align: "center", sortable: false },
    { key: 19, label: "库房分类", visible: true, width: 180, align: "center", sortable: false },
    { key: 20, label: "财务分类", visible: true, width: 180, align: "center", sortable: false },
    { key: 21, label: "储存方式", visible: true, width: 180, align: "center", sortable: false },
    { key: 22, label: "计费", visible: true, width: 80, align: "center", sortable: false },
    { key: 23, label: "备注", visible: true, width: 180, align: "center", sortable: false }
  ];
}

export default {
  name: "firstQuery",
  dicts: ['biz_status','bill_type','in_warehouse_bill_type','way_status'],
  components: { SelectWarehouse, SelectFinanceCategoryLow, SelectWarehouseCategoryLow, RightToolbar, TableColumnSettingDialog },
  mixins: [
    createTableColumnSettingsMixin({
      createDefaultColumns: createDefaultFirstQueryColumns,
      configKey: "in_warehouse_first_query_columns",
      tableRef: "rthDetailTable",
      // 初始化：固化当前列宽/排序等参数（不恢复系统工厂值）
      initMode: "persist"
    })
  ],
  data() {
      return {
        // 遮罩层（A2：延后拉数前勿卡住转圈）
        loading: false,
        DialogComponentShow: false,
        isShow: true,
        // 选中数组
        ids: [],
        selectedRowKeys: [],
        toolbarMoreHover: false,
        toolbarMoreCloseTimer: null,
        tableHeight: 400,
        // 子表选中数据
        checkedStkIoBillEntry: [],
        // 非单个禁用
        single: true,
        // 非多个禁用
        multiple: true,
        // 显示搜索条件
        showSearch: true,
        // 总条数
        total: 0,
        // 入/退货表格数据
        warehouseList: [],
        displayData: [],
        totalInfo: {
          totalAmt: 0,
          totalQty: 0
        },
      stkMaterialList: [],
        // 入/退货明细表格数据
      stkIoBillEntryList: [],
      /** 更多检索：已选检索维度（多选） */
      moreSearchTypes: [],
      /** 各维度关键字，键与 moreSearchTypes 取值一致 */
      moreSearchKeywords: {},
      moreSearchOptions: [
        { value: "factory", label: "生产厂家" },
        { value: "materialName", label: "产品" },
        { value: "billNo", label: "单号" },
        { value: "materialSpeci", label: "规格" },
        { value: "materialModel", label: "型号" },
        { value: "batchNo", label: "批号" },
        { value: "batchNumber", label: "批次号" },
        { value: "warehouse", label: "仓库" },
        { value: "financeCategoryKeyword", label: "财务分类" },
        { value: "warehouseCategoryKeyword", label: "库房分类" }
      ],
      // 弹出层标题
      title: "",
      // 是否显示弹出层
      open: false,
      //是否显示
      action: true,
      // 查询参数
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        billNo: null,
        supplerId: null,
        billDate: null,
        materialNameLike: null,
        materialSpeciLike: null,
        materialModelLike: null,
        supplierKeyword: null,
        batchNo: null,
        batchNumberKeyword: null,
        warehouseIds: [],
        departmentId: null,
        billStatus: null,
        userId: null,
        billType: null,
        isBilling: null,
        financeCategoryKeyword: null,
        warehouseCategoryKeyword: null,
        isGz: null,
        financeCategoryIds: [],
        warehouseCategoryIds: [],
        beginDate: this.getStatDate(),
        endDate: this.getEndDate(),
      },
      // 表单参数
      form: {},
      // 表单校验
      rules: {
        supplerId: [
          { required: true, message: "供应商ID不能为空", trigger: "blur" }
        ],
        billDate: [
          { required: true, message: "入/退货日期不能为空", trigger: "blur" }
        ],
        warehouseId: [
          { required: true, message: "仓库ID不能为空", trigger: "blur" }
        ],
        billType: [
          { required: true, message: "入/退货类型不能为空", trigger: "change" }
        ],
      }
    };
  },
  computed: {
    moreSearchStorageKey() {
      return "spd.inWarehouse.query.first.moreSearchTypes";
    },
    builtInMoreSearchDefaults() {
      return [];
    },
    pageTotalQty() {
      return (this.displayData || []).reduce((s, r) => s + Number(r.materialQty || 0), 0);
    },
    pageTotalAmtFormatted() {
      const amt = (this.displayData || []).reduce((s, r) => s + Number(r.materialAmt || 0), 0);
      return this.$options.filters && this.$options.filters.formatCurrency
        ? this.$options.filters.formatCurrency(amt)
        : String(this.formatAmount(amt));
    }
  },
  watch: {
    showSearch() {
      this.$nextTick(() => this.updateTableHeight());
    }
  },
  created() {
    // A2：与到货验收一致，不在 created 同步拉数，先让查询壳完成首屏绘制
    this.moreSearchTypes = this.loadMoreSearchDefaults();
    this.onMoreSearchTypesChange(this.moreSearchTypes);
    this._columnConfigReady = Promise.resolve(this.loadUserColumnConfig()).finally(() => {
      this.ensureSpeciBeforeModel();
    });
  },
  mounted() {
    window.addEventListener('resize', this.updateTableHeight);
    this.$nextTick(() => {
      this.updateTableHeight();
      setTimeout(() => this.updateTableHeight(), 80);
      // 下一帧再请求列表，保证页面壳先可见
      requestAnimationFrame(() => {
        Promise.resolve(this._columnConfigReady).finally(() => {
          this.getList();
        });
      });
    });
  },
  activated() {
    this.$nextTick(() => this.updateTableHeight());
  },
  beforeDestroy() {
    this.clearToolbarMoreCloseTimer();
    window.removeEventListener('resize', this.updateTableHeight);
  },
  methods: {
    /** 规格列固定排在型号列前面（含已保存的个性化列序） */
    ensureSpeciBeforeModel() {
      const order =
        this.columnOrder && this.columnOrder.length
          ? this.columnOrder.slice()
          : (this.columns || []).map(c => c.key);
      const iModel = order.findIndex(k => String(k) === "6");
      const iSpeci = order.findIndex(k => String(k) === "7");
      if (iModel < 0 || iSpeci < 0 || iSpeci < iModel) return;
      const [speci] = order.splice(iSpeci, 1);
      const newModel = order.findIndex(k => String(k) === "6");
      order.splice(newModel, 0, speci);
      this.columnOrder = order;
      this.refreshTableColumns();
    },
    /** 表头拖拽改宽后写回列设置，供初始化/保存保留 */
    onDetailHeaderDragend(newWidth, _oldWidth, column) {
      if (!column || column.type === "selection" || column.type === "index") return;
      const label = column.label != null ? String(column.label) : "";
      if (!label) return;
      const col = (this.columns || []).find(c => c && String(c.label) === label);
      if (!col) return;
      const w = Number(newWidth);
      if (!Number.isFinite(w) || w < 40) return;
      col.width = Math.min(800, Math.round(w));
    },
    /** 初始化：只保留当前列间距与位置，绝不回退系统默认 */
    initColumnConfig() {
      if (typeof this.syncColumnWidthsFromTable === "function") {
        this.syncColumnWidthsFromTable();
      }
      this.ensureSpeciBeforeModel();
      const hiddenKeys = (this.columns || []).filter(c => !c.visible).map(c => c.key);
      const widths = {};
      const aligns = {};
      const sortables = {};
      (this.columns || []).forEach(c => {
        widths[String(c.key)] = Number(c.width) || 120;
        aligns[String(c.key)] = c.align || "center";
        sortables[String(c.key)] = !!c.sortable;
      });
      const orderKeys =
        this.columnOrder && this.columnOrder.length
          ? this.columnOrder.slice()
          : (this.columns || []).map(c => c.key);
      saveUserUiConfig({
        configKey: this.columnConfigKey,
        configValue: JSON.stringify({
          hiddenKeys,
          widths,
          aligns,
          sortables,
          orderKeys
        })
      })
        .then(() => {
          this.$modal.msgSuccess("已保留当前列间距与位置");
          this.refreshTableColumns();
        })
        .catch(() => {
          this.$modal.msgSuccess("已保留当前列间距与位置（本地）");
          this.refreshTableColumns();
        });
    },
    updateTableHeight() {
      this.$nextTick(() => {
        const panel = this.$refs.tablePanel;
        if (!panel) return;
        const h = Math.floor(panel.clientHeight);
        if (h > 120) {
          this.tableHeight = h;
          this.$nextTick(() => {
            if (this.$refs.rthDetailTable && this.$refs.rthDetailTable.doLayout) {
              this.$refs.rthDetailTable.doLayout();
            }
          });
        }
      });
    },
    /** 查询入/退货列表 */
    getList() {
      this.loading = true;
      const queryParams = this.buildListQueryParams();
      listRTHWarehouse(queryParams).then(response => {
        this.warehouseList = response.rows || [];
        this.total = response.total != null ? Number(response.total) : 0;
        this.totalInfo = response.totalInfo || { totalAmt: 0, totalQty: 0 };
        this.displayData = this.warehouseList.map((item, idx) => {
          const pageBase = ((this.queryParams.pageNum || 1) - 1) * (this.queryParams.pageSize || 10);
          return {
            ...item,
            unitPrice: item.unitPrice != null ? Number(item.unitPrice) : null,
            materialQty: item.materialQty != null ? Number(item.materialQty) : 0,
            materialAmt: item.materialAmt != null ? Number(item.materialAmt) : 0,
            _rowKey: `${pageBase + idx}_${item.id || ''}_${item.billNo || ''}_${item.materialCode || ''}`
          };
        });
        this.selectedRowKeys = [];
        this.ids = [];
        this.loading = false;
      }).catch(() => {
        this.warehouseList = [];
        this.displayData = [];
        this.total = 0;
        this.totalInfo = { totalAmt: 0, totalQty: 0 };
        this.loading = false;
      });
    },
    sortByStr(a, b, getVal) {
      const va = (getVal(a) || '').toString().trim();
      const vb = (getVal(b) || '').toString().trim();
      return va.localeCompare(vb, 'zh-CN');
    },
    sortByNum(a, b, prop) {
      const va = Number(a[prop]);
      const vb = Number(b[prop]);
      if (isNaN(va) && isNaN(vb)) return 0;
      if (isNaN(va)) return 1;
      if (isNaN(vb)) return -1;
      return va - vb;
    },
    sortByMaterialCode(a, b) { return this.sortByStr(a, b, r => r.materialCode || ''); },
    sortByMaterialName(a, b) { return this.sortByStr(a, b, r => r.materialName || ''); },
    sortByWarehouse(a, b) { return this.sortByStr(a, b, r => r.warehouseName || ''); },
    sortBySupplier(a, b) { return this.sortByStr(a, b, r => r.supplierName || ''); },
    sortByBillNo(a, b) { return this.sortByStr(a, b, r => r.billNo || ''); },
    sortBySpeci(a, b) { return this.sortByStr(a, b, r => r.materialSpeci || ''); },
    sortByModel(a, b) { return this.sortByStr(a, b, r => r.materialModel || ''); },
    sortByUnitName(a, b) { return this.sortByStr(a, b, r => r.unitName || ''); },
    sortByUnitPrice(a, b) { return this.sortByNum(a, b, 'unitPrice'); },
    formatBillingYesNo(row) {
      const v = row && row.material ? row.material.isBilling : null;
      if (v === '1' || v === 1) return '是';
      if (v === '0' || v === 0 || v === '2' || v === 2) return '否';
      return '--';
    },
    isBillingYes(row) {
      const v = row && row.material ? row.material.isBilling : null;
      return v === '1' || v === 1;
    },
    getStatDate(){
      // 当前日期往前推5天
      let myDate = new Date();
      myDate.setDate(myDate.getDate() - 5);
      let year = myDate.getFullYear();
      let month = myDate.getMonth() + 1;
      month = month < 10 ? "0" + month : month;
      let day = myDate.getDate();
      day = day < 10 ? "0" + day : day;
      let statDate = year + "-" + month + "-" + day;
      return statDate;
    },
    getEndDate(){
      // 当前日期
      let myDate = new Date();
      let year = myDate.getFullYear();
      let month = myDate.getMonth() + 1;
      month = month < 10 ? "0" + month : month;
      let day = myDate.getDate();
      day = day < 10 ? "0" + day : day;
      let endDate = year + "-" + month + "-" + day;
      return endDate;
    },
    // 取消按钮
    cancel() {
      this.open = false;
      this.reset();
    },
    // 表单重置
    reset() {
      this.form = {
        id: null,
        billNo: null,
        supplerId: null,
        billDate: null,
        warehouseId: null,
        departmentId: null,
        billStatus: null,
        userId: null,
        billType: null,
        delFlag: null,
        createBy: null,
        createTime: null,
        updateBy: null,
        updateTime: null,
        remark: null
      };
      this.stkIoBillEntryList = [];
      this.resetForm("form");
    },
    /** 搜索按钮操作 */
    handleQuery() {
      this.queryParams.pageNum = 1;
      this.getList();
    },
    /** 重置按钮操作 */
    resetQuery() {
      this.resetForm("queryForm");
      this.queryParams.billNo = null;
      this.queryParams.materialNameLike = null;
      this.queryParams.materialSpeciLike = null;
      this.queryParams.materialModelLike = null;
      this.queryParams.supplierKeyword = null;
      this.queryParams.batchNo = null;
      this.queryParams.batchNumberKeyword = null;
      this.queryParams.warehouseIds = [];
      this.queryParams.financeCategoryIds = [];
      this.queryParams.warehouseCategoryIds = [];
      this.queryParams.financeCategoryKeyword = null;
      this.queryParams.warehouseCategoryKeyword = null;
      this.moreSearchTypes = this.loadMoreSearchDefaults();
      this.moreSearchKeywords = {};
      this.onMoreSearchTypesChange(this.moreSearchTypes);
      this.handleQuery();
    },
    handleSizeChange(val) {
      this.queryParams.pageSize = val;
      this.queryParams.pageNum = 1;
      this.getList();
    },
    handleCurrentChange(val) {
      this.queryParams.pageNum = val;
      this.getList();
    },
    loadMoreSearchDefaults() {
      const bar = this.$refs.moreSearchBar;
      let list = [];
      if (bar && typeof bar.loadDefaults === "function") {
        list = bar.loadDefaults() || [];
      } else {
        const fallback = this.builtInMoreSearchDefaults.slice();
        try {
          const raw = localStorage.getItem(this.moreSearchStorageKey);
          if (!raw) return fallback;
          const parsed = JSON.parse(raw);
          if (!Array.isArray(parsed)) return fallback;
          const allow = new Set(this.moreSearchOptions.map(o => o.value));
          const cleaned = parsed.filter(v => allow.has(v));
          list = cleaned.length ? cleaned : fallback;
        } catch (e) {
          return fallback;
        }
      }
      // 供应商已固定首行，从更多检索默认中剔除
      return (list || []).filter(v => v !== "supplier");
    },
    onMoreSearchTypesChange(val) {
      const set = new Set((val || []).filter(v => v !== "supplier"));
      if (!set.has("warehouse")) {
        this.queryParams.warehouseIds = [];
      }
      Object.keys(this.moreSearchKeywords).forEach(k => {
        if (!set.has(k) || k === "supplier") {
          this.$delete(this.moreSearchKeywords, k);
        }
      });
      Array.from(set).forEach(k => {
        if (k === "warehouse") {
          return;
        }
        if (!Object.prototype.hasOwnProperty.call(this.moreSearchKeywords, k)) {
          this.$set(this.moreSearchKeywords, k, "");
        }
      });
    },
    moreSearchTypeLabel(t) {
      const map = {
        factory: "生产厂家",
        materialName: "产品",
        billNo: "单号",
        materialSpeci: "规格",
        materialModel: "型号",
        batchNo: "批号",
        batchNumber: "批次号",
        warehouse: "仓库",
        financeCategoryKeyword: "财务分类",
        warehouseCategoryKeyword: "库房分类"
      };
      return map[t] || t;
    },
    moreSearchPlaceholderFor(t) {
      // 顶部检索框提示与「更多检索」选项名一致，仅短名
      return this.moreSearchTypeLabel(t) || "请输入";
    },
    // 多选框选中数据
    handleSelectionChange(selection) {
      this.ids = selection.map(item => item.id)
      this.single = selection.length!==1
      this.multiple = !selection.length
      this.selectedRowKeys = (selection || []).map(row => this.getDetailRowKey(row))
    },
    /** 双击行：切换勾选（已选则取消，未选则选中） */
    handleDetailRowDblclick(row) {
      const table = this.$refs.rthDetailTable;
      if (!table || !row) return;
      const key = this.getDetailRowKey(row);
      const selected = key && this.selectedRowKeys.indexOf(key) !== -1;
      table.toggleRowSelection(row, !selected);
    },
    getDetailRowKey(row) {
      return (row && row._rowKey) || (row && row.id) || '';
    },
    /** 勾选行高亮 class；与悬停样式独立 */
    rthDetailRowClassName({ row }) {
      const key = this.getDetailRowKey(row);
      if (key && this.selectedRowKeys.indexOf(key) !== -1) {
        return 'rth-row-selected';
      }
      return '';
    },
    saveMoreSearchDefaults() {
      const bar = this.$refs.moreSearchBar;
      if (bar && typeof bar.saveDefaults === 'function') {
        bar.saveDefaults();
      }
    },
    clearToolbarMoreCloseTimer() {
      if (this.toolbarMoreCloseTimer) {
        clearTimeout(this.toolbarMoreCloseTimer);
        this.toolbarMoreCloseTimer = null;
      }
    },
    setToolbarMoreVisible(visible) {
      const sel = this.$refs.toolbarMoreSelect;
      if (!sel) return;
      if (sel.visible === visible) return;
      sel.visible = visible;
      if (!visible && typeof sel.blur === 'function') {
        sel.blur();
      }
    },
    onToolbarMoreEnter() {
      this.toolbarMoreHover = true;
      this.clearToolbarMoreCloseTimer();
      this.setToolbarMoreVisible(true);
    },
    onToolbarMoreLeave() {
      this.toolbarMoreHover = false;
      this.clearToolbarMoreCloseTimer();
      this.toolbarMoreCloseTimer = setTimeout(() => {
        if (!this.toolbarMoreHover) {
          this.setToolbarMoreVisible(false);
        }
      }, 120);
    },
    onToolbarMoreVisibleChange(visible) {
      if (!visible) {
        this.toolbarMoreHover = false;
      }
    },
    /** 复选框选中数据 */
    handleStkIoBillEntrySelectionChange(selection) {
      this.checkedStkIoBillEntry = selection.map(item => item.index)
    },
    /** 导出：与出/退库汇总(供应商)相同版式（xlsx、宋体、标题、表头加粗、空行、合计红色） */
    async handleExport() {
      const queryParams = this.buildListQueryParams();
      const requestParams = { ...queryParams, pageNum: 1, pageSize: 10000 };
      this.loading = true;
      try {
        const response = await listRTHWarehouse(requestParams);
        const rows = (response.rows || []).map(item => ({
          ...item,
          unitPrice: item.unitPrice != null ? Number(item.unitPrice) : null,
          materialQty: item.materialQty != null ? Number(item.materialQty) : 0,
          materialAmt: item.materialAmt != null ? Number(item.materialAmt) : 0,
        }));
        if (!rows.length) {
          this.$message && this.$message.warning('暂无数据可导出');
          return;
        }
        const wayOpts = this.dict.type.way_status || [];
        const resolveWay = v => {
          if (v == null || v === '') return '';
          const hit = wayOpts.find(d => String(d.value) === String(v));
          return hit ? hit.label : String(v);
        };
        const now = new Date();
        const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
        await exportRTHWarehouseDetailStyledXlsx({
          rows,
          beginDate: this.queryParams.beginDate || '',
          endDate: this.queryParams.endDate || this.queryParams.beginDate || '',
          fileName: `入退货明细表${dateStr}.xlsx`,
          resolveWay,
        });
      } catch (e) {
        console.error(e);
        this.$message && this.$message.error('导出失败，请稍后重试');
      } finally {
        this.loading = false;
      }
    },
    buildListQueryParams() {
      const queryParams = { ...this.queryParams };
      queryParams.materialNameLike = null;
      queryParams.materialSpeciLike = null;
      queryParams.materialModelLike = null;
      queryParams.factoryKeyword = null;
      queryParams.batchNo = null;
      queryParams.batchNumberKeyword = null;
      queryParams.billNo = null;
      queryParams.financeCategoryKeyword = null;
      queryParams.warehouseCategoryKeyword = null;
      queryParams.supplerId = null;
      // 供应商固定首行
      const supplierKw = queryParams.supplierKeyword != null ? String(queryParams.supplierKeyword).trim() : '';
      queryParams.supplierKeyword = supplierKw || null;
      if (!queryParams.beginDate || queryParams.beginDate === '') {
        queryParams.beginDate = null;
      }
      if (!queryParams.endDate || queryParams.endDate === '') {
        queryParams.endDate = null;
      } else if (queryParams.endDate && queryParams.endDate.length === 10) {
        queryParams.endDate = `${queryParams.endDate} 23:59:59`;
      }
      if (Array.isArray(queryParams.financeCategoryIds) && queryParams.financeCategoryIds.length === 0) {
        queryParams.financeCategoryIds = null;
      }
      if (Array.isArray(queryParams.warehouseCategoryIds) && queryParams.warehouseCategoryIds.length === 0) {
        queryParams.warehouseCategoryIds = null;
      }
      if (Array.isArray(queryParams.warehouseIds) && queryParams.warehouseIds.length === 0) {
        queryParams.warehouseIds = null;
      }
      queryParams.warehouseId = null;
      const types = this.moreSearchTypes || [];
      if (!types.includes("warehouse")) {
        queryParams.warehouseIds = null;
      }
      types.forEach(t => {
        if (t === "warehouse" || t === "supplier") {
          return;
        }
        const raw = this.moreSearchKeywords[t];
        const kw = raw != null ? String(raw).trim() : "";
        if (!kw) {
          return;
        }
        switch (t) {
          case "factory":
            queryParams.factoryKeyword = kw;
            break;
          case "materialName":
            queryParams.materialNameLike = kw;
            break;
          case "billNo":
            queryParams.billNo = kw;
            break;
          case "materialSpeci":
            queryParams.materialSpeciLike = kw;
            break;
          case "materialModel":
            queryParams.materialModelLike = kw;
            break;
          case "batchNo":
            queryParams.batchNo = kw;
            break;
          case "batchNumber":
            queryParams.batchNumberKeyword = kw;
            break;
          case "financeCategoryKeyword":
            queryParams.financeCategoryKeyword = kw;
            break;
          case "warehouseCategoryKeyword":
            queryParams.warehouseCategoryKeyword = kw;
            break;
          default:
            break;
        }
      });
      Object.keys(queryParams).forEach(key => {
        if (queryParams[key] === '') queryParams[key] = null;
      });
      return queryParams;
    },
  }
};
</script>

<style>
/* 取消内层 app-container 的左右 padding；高度由外层 flex 分配，勿再套 100vh
 * 注意：根节点不要写 display:!important，否则会盖掉 v-show 的 display:none，导致多页签叠在一起 */
.app-container.first-inventory-page {
  padding-top: 0 !important;
  padding-left: 0 !important;
  padding-right: 0 !important;
  padding-bottom: 0 !important;
  display: flex;
  flex-direction: column;
  height: 100% !important;
  max-height: 100% !important;
  min-height: 0 !important;
  overflow: hidden !important;
  box-sizing: border-box !important;
}

/* 分页行：合计左、翻页右同一行，完整显示不被裁切 */
.first-inventory-page .pagination-wrapper {
  display: flex !important;
  align-items: center !important;
  flex-wrap: nowrap !important;
  flex: 0 0 auto !important;
  gap: 12px !important;
  margin-top: 4px !important;
  margin-bottom: 0 !important;
  padding: 4px 0 6px !important;
  min-height: 40px !important;
  overflow: visible !important;
}
.first-inventory-page .pagination-wrapper .pagination-summary {
  flex: 0 1 auto;
  min-width: 0;
  font-size: 14px;
  line-height: 32px;
  /* 文字与明细表头同色 */
  color: #404854 !important;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.first-inventory-page .pagination-wrapper .pagination-summary .summary-label {
  font-weight: 700;
  color: #404854 !important;
}
.first-inventory-page .pagination-wrapper .pagination-summary .summary-num {
  color: #f56c6c !important;
  font-weight: 600;
}
/* 合计金额数字：强制 #f56c6c（压过全局/表头色） */
html body .app-container.first-inventory-page .pagination-wrapper .pagination-summary .summary-amt,
.first-inventory-page .pagination-wrapper .pagination-summary .summary-amt {
  color: #f56c6c !important;
  font-weight: 600;
}
.first-inventory-page .pagination-wrapper .pagination-container {
  position: relative !important;
  height: auto !important;
  min-height: 32px !important;
  margin-top: 0 !important;
  margin-bottom: 0 !important;
  margin-left: auto !important;
  padding: 0 4px !important;
  flex: 0 0 auto !important;
  overflow: visible !important;
  background: transparent !important;
}
.first-inventory-page .pagination-wrapper .pagination-container .el-pagination {
  position: relative !important;
  right: auto !important;
  padding: 0 !important;
  white-space: nowrap;
  display: flex !important;
  align-items: center !important;
  flex-wrap: nowrap !important;
}

/* 工具栏：更多检索在导出后，与「保存查询条件」紧凑排列 */
.first-inventory-page .list-toolbar-left {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  flex: 0 0 auto;
  gap: 8px;
}
.first-inventory-page .list-toolbar-right {
  margin-left: auto;
  display: inline-flex !important;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: nowrap;
  gap: 6px !important;
  flex: 0 0 auto !important;
  width: auto !important;
}
.first-inventory-page .list-toolbar-right > * {
  flex: 0 0 auto;
}
.first-inventory-page .toolbar-more-search {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  position: relative;
  overflow: visible;
  flex-shrink: 0;
}
.first-inventory-page .toolbar-more-search .more-search-type,
.first-inventory-page .toolbar-more-search .more-search-type.el-select,
.first-inventory-page .toolbar-more-search .el-select {
  width: 148px !important;
  min-width: 148px !important;
  max-width: 148px !important;
}
.first-inventory-page .toolbar-more-search .el-select > .el-input,
.first-inventory-page .toolbar-more-search .el-select .el-input__inner {
  width: 148px !important;
  max-width: 148px !important;
}
.first-inventory-page .toolbar-more-search .el-select-dropdown {
  z-index: 30;
  min-width: 148px !important;
}

/* 搜索区：与出/退库明细一致，不再用负 margin 硬顶 */
.first-inventory-page .list-query-panel.form-fields-container {
  margin-top: 0 !important;
  margin-bottom: 4px !important;
  box-sizing: border-box;
}
.first-inventory-page .list-query-panel .more-search-bar {
  margin-bottom: 6px;
}
.first-inventory-page .list-query-panel .ctk-more-search-bar--hidden {
  display: none !important;
  height: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
  overflow: hidden !important;
}
.first-inventory-page .list-query-panel .query-row-second {
  margin-top: 0;
  margin-bottom: 0 !important;
}
.first-inventory-page .list-query-panel .query-row-second-inner {
  padding-bottom: 0 !important;
}
.first-inventory-page .list-query-panel .el-form {
  margin-bottom: 0 !important;
}
.first-inventory-page .list-query-panel .el-form-item {
  margin-bottom: 0 !important;
}

/* 工具栏与明细表间距：与「搜索框 ↔ 导出行」一致（4px） */
.first-inventory-page .ctk-list-toolbar.list-toolbar,
.first-inventory-page .list-toolbar {
  margin-top: 0 !important;
  margin-bottom: 4px !important;
  flex: 0 0 auto;
}
.first-inventory-page .table-container {
  margin-top: 0 !important;
}

/* 明细表：悬停 / 勾选高亮 */
.first-inventory-page .rth-detail-main-table .el-table__body tr:hover > td {
  background-color: #D6EBFF !important;
}
.first-inventory-page .rth-detail-main-table .el-table__body tr.rth-row-selected > td {
  background-color: #B8DAFF !important;
}
.first-inventory-page .rth-detail-main-table .el-table__body tr.rth-row-selected:hover > td {
  background-color: #A0CBFF !important;
}
.first-inventory-page .rth-detail-main-table th.rth-select-col,
.first-inventory-page .rth-detail-main-table td.rth-select-col,
.first-inventory-page .rth-detail-main-table th.el-table-column--selection,
.first-inventory-page .rth-detail-main-table td.el-table-column--selection {
  position: sticky;
  left: 0;
  z-index: 2;
  box-shadow: 2px 0 0 0 #e2e8f0;
}
.first-inventory-page .rth-detail-main-table th.rth-select-col,
.first-inventory-page .rth-detail-main-table th.el-table-column--selection {
  z-index: 3;
  background-color: #f1f5f9 !important;
}
.first-inventory-page .rth-detail-main-table td.rth-select-col,
.first-inventory-page .rth-detail-main-table td.el-table-column--selection {
  background-color: #fff;
}
.first-inventory-page .rth-detail-main-table .el-table__body tr.el-table__row--striped td.rth-select-col,
.first-inventory-page .rth-detail-main-table .el-table__body tr.el-table__row--striped td.el-table-column--selection {
  background-color: #fafafa;
}
.first-inventory-page .rth-detail-main-table .el-table__body tr:hover > td.rth-select-col,
.first-inventory-page .rth-detail-main-table .el-table__body tr:hover > td.el-table-column--selection {
  background-color: #D6EBFF;
}
.first-inventory-page .rth-detail-main-table .el-table__body tr.rth-row-selected > td.rth-select-col,
.first-inventory-page .rth-detail-main-table .el-table__body tr.rth-row-selected > td.el-table-column--selection {
  background-color: #B8DAFF;
}
.first-inventory-page .rth-detail-main-table .el-table__body tr.rth-row-selected:hover > td.rth-select-col,
.first-inventory-page .rth-detail-main-table .el-table__body tr.rth-row-selected:hover > td.el-table-column--selection {
  background-color: #A0CBFF;
}
.first-inventory-page .rth-detail-main-table td.rth-select-col .cell,
.first-inventory-page .rth-detail-main-table td.el-table-column--selection .cell,
.first-inventory-page .rth-detail-main-table th.rth-select-col .cell,
.first-inventory-page .rth-detail-main-table th.el-table-column--selection .cell {
  text-align: center !important;
  justify-content: center !important;
  background: transparent;
}

/* 表头/行高/列间距与库存明细查询完全一致（42px，左右 6px） */
.first-inventory-page .rth-detail-main-table .el-table__header-wrapper th,
.first-inventory-page .rth-detail-main-table .el-table__header-wrapper th.el-table__cell {
  background-color: #f1f5f9 !important;
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  letter-spacing: 0.02em;
  border-right-color: #e2e8f0 !important;
  border-bottom-color: #e2e8f0 !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  vertical-align: middle !important;
}
.first-inventory-page .rth-detail-main-table .el-table__header th.gutter {
  background-color: #f1f5f9 !important;
}
.first-inventory-page .rth-detail-main-table .el-table__header-wrapper th .cell,
.first-inventory-page .rth-detail-main-table .el-table__header-wrapper th > .cell,
.first-inventory-page .rth-detail-main-table .el-table__header-wrapper th.el-table__cell > .cell {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  text-align: center !important;
  height: 42px !important;
  line-height: 20px !important;
  box-sizing: border-box !important;
  vertical-align: middle !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
}
.first-inventory-page .rth-detail-main-table .caret-wrapper {
  height: 34px !important;
  width: 24px !important;
  flex-shrink: 0;
  vertical-align: middle !important;
}
.first-inventory-page .rth-detail-main-table .sort-caret {
  left: 7px !important;
}
.first-inventory-page .rth-detail-main-table .sort-caret.ascending {
  border-bottom-color: rgba(48, 49, 51, 0.35);
  top: 5px !important;
}
.first-inventory-page .rth-detail-main-table .sort-caret.descending {
  border-top-color: rgba(48, 49, 51, 0.35);
  bottom: 7px !important;
}
.first-inventory-page .rth-detail-main-table .ascending .sort-caret.ascending {
  border-bottom-color: #2563EB;
}
.first-inventory-page .rth-detail-main-table .descending .sort-caret.descending {
  border-top-color: #2563EB;
}
.first-inventory-page .rth-detail-main-table .el-table__body td.el-table__cell {
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  box-sizing: border-box !important;
  overflow: hidden !important;
}
/* flex 居中时必须限制溢出，否则长文本会盖住右侧列 */
.first-inventory-page .rth-detail-main-table .el-table__body td.el-table__cell > .cell {
  height: 42px !important;
  line-height: 20px !important;
  display: flex !important;
  align-items: center !important;
  box-sizing: border-box !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
  min-width: 0 !important;
  max-width: 100% !important;
}
.first-inventory-page .rth-detail-main-table .el-table__body td.el-table__cell > .cell > * {
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
  min-width: 0 !important;
  max-width: 100% !important;
}
.first-inventory-page .rth-detail-main-table .el-table__header-wrapper th .cell,
.first-inventory-page .rth-detail-main-table .el-table__fixed-header-wrapper th .cell,
.first-inventory-page .rth-detail-main-table .el-table__body td.el-table__cell > .cell,
.first-inventory-page .rth-detail-main-table .el-table__fixed-body-wrapper td.el-table__cell > .cell {
  padding-left: 6px !important;
  padding-right: 6px !important;
}

/* 指定列表头字色 #513AEF（压过 #334155） */
html body .app-container.first-inventory-page .rth-detail-main-table.el-table th.list-th-accent,
html body .app-container.first-inventory-page .rth-detail-main-table.el-table th.list-th-accent.el-table__cell,
html body .app-container.first-inventory-page .rth-detail-main-table.el-table th.list-th-accent > .cell,
html body .app-container.first-inventory-page .rth-detail-main-table .el-table__header-wrapper th.list-th-accent,
html body .app-container.first-inventory-page .rth-detail-main-table .el-table__header-wrapper th.list-th-accent.el-table__cell,
html body .app-container.first-inventory-page .rth-detail-main-table .el-table__header-wrapper th.list-th-accent > .cell,
html body .app-container.first-inventory-page .rth-detail-main-table .el-table__header-wrapper th.list-th-accent .cell,
html body .app-container.first-inventory-page .rth-detail-main-table .el-table__fixed-header-wrapper th.list-th-accent,
html body .app-container.first-inventory-page .rth-detail-main-table .el-table__fixed-header-wrapper th.list-th-accent > .cell,
html body .app-container.first-inventory-page .rth-detail-main-table .el-table__fixed-header-wrapper th.list-th-accent .cell {
  color: #513AEF !important;
}
</style>

<style scoped>
.app-container {
  margin-top: 0;
  padding-top: 0 !important;
  display: flex;
  flex-direction: column;
  height: 100%;
  max-height: 100%;
  min-height: 0;
  overflow: hidden;
  box-sizing: border-box;
}

.query-row-left {
  margin-bottom: 2px;
}

.query-item-inline {
  display: inline-block;
  margin-right: 16px;
  margin-bottom: 2px;
}

.query-item-inline .el-form-item__label {
  width: 80px !important;
}

.query-item-inline .el-form-item {
  margin-bottom: 0;
}

.query-select-wrapper {
  width: 180px;
}

.more-search-item >>> .el-form-item__content {
  line-height: 32px;
  max-width: 100%;
}
.more-search-row {
  display: inline-flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 8px;
}
.more-search-row--multi {
  flex-wrap: wrap;
  align-items: flex-start;
  max-width: 100%;
}
.more-search-dynamic-field {
  display: inline-flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 6px;
  margin-top: 2px;
}
.more-search-field-label {
  color: #606266;
  font-size: 12px;
  white-space: nowrap;
  flex-shrink: 0;
}
.more-search-label {
  color: #606266;
  font-size: 12px;
  white-space: nowrap;
}
.more-search-type {
  width: 148px;
  min-width: 148px;
  max-width: 148px;
}
.more-search-input {
  width: 200px;
}
.more-search-input--dynamic {
  width: 180px;
}

.category-multi-wrap {
  width: 158px !important;
  max-width: 158px;
}
.category-multi-wrap >>> .el-select {
  width: 100%;
  max-width: 100%;
}

.more-search-warehouse-wrap {
  width: 210px;
}
.more-search-warehouse-wrap >>> .el-select {
  width: 100%;
}

.query-row-second {
  margin-top: 0;
  margin-bottom: 0;
}
.query-row-second-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  overflow: visible;
  width: 100%;
  gap: 8px;
  padding-bottom: 0;
}
.query-row-second-inner .el-form-item {
  flex: 0 0 auto;
  margin-bottom: 0 !important;
  margin-right: 0;
  white-space: nowrap;
}

.query-row-second .el-form-item {
  white-space: nowrap;
  margin-bottom: 0;
}

.query-row-second .el-form-item .el-form-item__content {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
}

.query-row-second-inner .el-form-item .el-form-item__content {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
}

.ctk-query-actions {
  margin-left: 0;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

/* 第一行：固定供应商 + 更多检索动态字段 */
.ctk-query-top-fields {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  width: 100%;
  margin-bottom: 8px;
  box-sizing: border-box;
}
.ctk-more-search-bar--hidden {
  display: none !important;
  height: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
  overflow: hidden !important;
}

.query-item-date-range .query-date-start,
.query-item-date-range .query-date-end {
  width: 138px;
}

.query-item-date-range .query-date-start {
  margin-right: 6px;
}

.query-item-date-range .query-date-end {
  margin-left: 6px;
}

.query-item-date-range .query-date-sep {
  margin: 0 2px;
  flex-shrink: 0;
}

.form-fields-container {
  margin-bottom: 4px;
  margin-top: 0;
  margin-left: 0;
  margin-right: 0;
  flex: 0 0 auto;
}

.ctk-list-toolbar.list-toolbar {
  margin-top: 0 !important;
  margin-bottom: 4px !important;
  flex: 0 0 auto;
}

.button-row-inventory {
  margin-top: 0 !important;
  margin-bottom: 0 !important;
  padding-top: 0 !important;
}

.button-row-inventory-flex {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.button-row-left {
  display: flex;
  align-items: center;
  gap: 10px;
}
.button-row-right {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
}

.table-container {
  margin-top: 0;
  margin-bottom: 0;
  overflow: hidden;
  width: 100%;
  min-width: 0;
  min-height: 0;
  margin-left: 0;
  margin-right: 0;
  position: relative;
  flex: 1 1 auto;
}

/* 表体区域横向滚动 */
.table-container ::v-deep .el-table__body-wrapper {
  overflow-x: auto !important;
  overflow-y: auto !important;
  padding-bottom: 0;
}

.table-container ::v-deep .el-table__body-wrapper::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}
.table-container ::v-deep .el-table__body-wrapper::-webkit-scrollbar-track {
  background: #f1f1f1 !important;
  border-radius: 3px !important;
}
.table-container ::v-deep .el-table__body-wrapper::-webkit-scrollbar-thumb {
  background: #a8a8a8 !important;
  border-radius: 3px !important;
  min-width: 2px !important;
  min-height: 4px !important;
  background-clip: padding-box;
  border: 2px solid transparent;
}
.table-container ::v-deep .el-table__body-wrapper::-webkit-scrollbar-thumb:hover {
  background: #909090 !important;
}

/* 与库存明细一致：列间距左右 6px，上下由 42px 行高控制 */
.table-container ::v-deep .rth-detail-main-table th.el-table__cell {
  padding: 0 6px !important;
}
.table-container ::v-deep .rth-detail-main-table td.el-table__cell {
  padding-left: 6px !important;
  padding-right: 6px !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
}
.table-container ::v-deep .rth-detail-main-table thead th.el-table__cell > .cell,
.table-container ::v-deep .rth-detail-main-table tbody td.el-table__cell > .cell {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  word-break: normal;
}
.table-container ::v-deep .rth-detail-main-table .cell {
  padding-left: 6px;
  padding-right: 6px;
}

.table-container ::v-deep .el-table th.col-serial-center .cell,
.table-container ::v-deep .el-table td.col-serial-center .cell {
  text-align: center !important;
}

.table-container ::v-deep .col-serial-center-text {
  display: block;
  width: 100%;
  text-align: center;
}

/* 计费列：是/否按钮式展示（与耗材档案启用列一致） */
.table-container ::v-deep .el-table th.col-yn-center .cell,
.table-container ::v-deep .el-table td.col-yn-center .cell {
  text-align: center !important;
  justify-content: center;
}
.material-yn-btn {
  display: inline-block;
  min-width: 36px;
  padding: 2px 10px;
  border-radius: 4px;
  font-size: 12px;
  line-height: 20px;
  text-align: center;
  color: #fff;
  cursor: default;
  user-select: none;
  box-sizing: border-box;
}
.material-yn-btn--yes {
  background-color: #409eff;
}
.material-yn-btn--no {
  background-color: #909399;
}
</style>
